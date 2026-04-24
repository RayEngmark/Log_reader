import { create } from "zustand";
import type { FileId, Match, SearchFlags, SearchId } from "../ipc/contracts";
import { ipc } from "../ipc/client";

export type SearchStatus = "idle" | "searching" | "done" | "cancelled" | "error";

interface SearchPerFile {
  pattern: string;
  flags: SearchFlags;
  searchId: SearchId | null;
  matches: Match[];
  currentIndex: number; // index into matches
  status: SearchStatus;
  elapsedMs: number;
  error?: string;
}

const emptyPerFile: SearchPerFile = {
  pattern: "",
  flags: { caseInsensitive: false, wholeWord: false, regex: true },
  searchId: null,
  matches: [],
  currentIndex: 0,
  status: "idle",
  elapsedMs: 0,
};

interface SearchStoreState {
  byFile: Record<FileId, SearchPerFile>;
  get: (fileId: FileId) => SearchPerFile;
  setPattern: (fileId: FileId, pattern: string) => void;
  setFlags: (fileId: FileId, flags: Partial<SearchFlags>) => void;
  run: (fileId: FileId) => Promise<void>;
  cancel: (fileId: FileId) => Promise<void>;
  clear: (fileId: FileId) => void;
  appendMatches: (fileId: FileId, searchId: SearchId, matches: Match[]) => void;
  markDone: (fileId: FileId, searchId: SearchId, elapsed: number, cancelled: boolean) => void;
  goTo: (fileId: FileId, delta: number) => number | null;
  setCurrent: (fileId: FileId, idx: number) => void;
}

export const useSearchStore = create<SearchStoreState>((set, get) => ({
  byFile: {},
  get(fileId) {
    return get().byFile[fileId] ?? emptyPerFile;
  },
  setPattern(fileId, pattern) {
    set((s) => ({
      byFile: {
        ...s.byFile,
        [fileId]: { ...(s.byFile[fileId] ?? emptyPerFile), pattern },
      },
    }));
  },
  setFlags(fileId, flags) {
    set((s) => {
      const prev = s.byFile[fileId] ?? emptyPerFile;
      return {
        byFile: {
          ...s.byFile,
          [fileId]: { ...prev, flags: { ...prev.flags, ...flags } },
        },
      };
    });
  },
  async run(fileId) {
    const cur = get().byFile[fileId] ?? emptyPerFile;
    if (!cur.pattern) return;
    // Cancel previous if running.
    if (cur.searchId != null && cur.status === "searching") {
      await ipc.cancelSearch(fileId, cur.searchId).catch(() => undefined);
    }
    set((s) => ({
      byFile: {
        ...s.byFile,
        [fileId]: {
          ...cur,
          matches: [],
          currentIndex: 0,
          status: "searching",
          elapsedMs: 0,
          error: undefined,
        },
      },
    }));
    try {
      const searchId = await ipc.search(fileId, cur.pattern, cur.flags);
      set((s) => {
        const prev = s.byFile[fileId] ?? emptyPerFile;
        return {
          byFile: { ...s.byFile, [fileId]: { ...prev, searchId } },
        };
      });
    } catch (err) {
      set((s) => {
        const prev = s.byFile[fileId] ?? emptyPerFile;
        return {
          byFile: {
            ...s.byFile,
            [fileId]: {
              ...prev,
              status: "error",
              error: String(err),
            },
          },
        };
      });
    }
  },
  async cancel(fileId) {
    const cur = get().byFile[fileId];
    if (cur?.searchId != null) {
      await ipc.cancelSearch(fileId, cur.searchId).catch(() => undefined);
    }
  },
  clear(fileId) {
    set((s) => {
      const copy = { ...s.byFile };
      delete copy[fileId];
      return { byFile: copy };
    });
  },
  appendMatches(fileId, searchId, matches) {
    set((s) => {
      const prev = s.byFile[fileId];
      if (!prev || prev.searchId !== searchId) return {};
      return {
        byFile: {
          ...s.byFile,
          [fileId]: { ...prev, matches: [...prev.matches, ...matches] },
        },
      };
    });
  },
  markDone(fileId, searchId, elapsed, cancelled) {
    set((s) => {
      const prev = s.byFile[fileId];
      if (!prev || prev.searchId !== searchId) return {};
      return {
        byFile: {
          ...s.byFile,
          [fileId]: {
            ...prev,
            status: cancelled ? "cancelled" : "done",
            elapsedMs: elapsed,
          },
        },
      };
    });
  },
  goTo(fileId, delta) {
    const prev = get().byFile[fileId];
    if (!prev || prev.matches.length === 0) return null;
    const n = prev.matches.length;
    const next = ((prev.currentIndex + delta) % n + n) % n;
    set((s) => ({
      byFile: { ...s.byFile, [fileId]: { ...prev, currentIndex: next } },
    }));
    return prev.matches[next].lineIndex;
  },
  setCurrent(fileId, idx) {
    set((s) => {
      const prev = s.byFile[fileId];
      if (!prev) return {};
      const clamped = Math.max(0, Math.min(idx, prev.matches.length - 1));
      return {
        byFile: { ...s.byFile, [fileId]: { ...prev, currentIndex: clamped } },
      };
    });
  },
}));
