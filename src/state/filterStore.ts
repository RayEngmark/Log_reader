import { create } from "zustand";
import type { FileId, FilterId, FilterMode, FilterRule } from "../ipc/contracts";
import { ipc } from "../ipc/client";

interface FilterPerFile {
  rules: FilterRule[];
  filterId: FilterId | null;
  virtualLineCount: number | null;
  applying: boolean;
  lastElapsedMs: number;
  error?: string;
}

const empty: FilterPerFile = {
  rules: [],
  filterId: null,
  virtualLineCount: null,
  applying: false,
  lastElapsedMs: 0,
};

interface FilterStoreState {
  byFile: Record<FileId, FilterPerFile>;
  get: (fileId: FileId) => FilterPerFile;
  addRule: (fileId: FileId, mode: FilterMode) => string;
  updateRule: (fileId: FileId, ruleId: string, patch: Partial<FilterRule>) => void;
  removeRule: (fileId: FileId, ruleId: string) => void;
  apply: (fileId: FileId) => Promise<void>;
  clear: (fileId: FileId) => Promise<void>;
}

const DEFAULT_COLORS = ["#f48771", "#dcdcaa", "#9cdcfe", "#c586c0", "#4ec9b0"];

export const useFilterStore = create<FilterStoreState>((set, get) => ({
  byFile: {},
  get(fileId) {
    return get().byFile[fileId] ?? empty;
  },
  addRule(fileId, mode) {
    const cur = get().byFile[fileId] ?? empty;
    const id = `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const color = DEFAULT_COLORS[cur.rules.length % DEFAULT_COLORS.length];
    const rule: FilterRule = {
      id,
      pattern: "",
      mode,
      color,
      caseInsensitive: true,
      enabled: true,
    };
    set((s) => ({
      byFile: {
        ...s.byFile,
        [fileId]: { ...cur, rules: [...cur.rules, rule] },
      },
    }));
    return id;
  },
  updateRule(fileId, ruleId, patch) {
    set((s) => {
      const cur = s.byFile[fileId] ?? empty;
      return {
        byFile: {
          ...s.byFile,
          [fileId]: {
            ...cur,
            rules: cur.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
          },
        },
      };
    });
  },
  removeRule(fileId, ruleId) {
    set((s) => {
      const cur = s.byFile[fileId] ?? empty;
      return {
        byFile: {
          ...s.byFile,
          [fileId]: { ...cur, rules: cur.rules.filter((r) => r.id !== ruleId) },
        },
      };
    });
  },
  async apply(fileId) {
    const cur = get().byFile[fileId] ?? empty;
    const validRules = cur.rules.filter((r) => r.enabled && r.pattern.trim().length > 0);
    if (validRules.length === 0) {
      await get().clear(fileId);
      return;
    }
    set((s) => ({
      byFile: {
        ...s.byFile,
        [fileId]: { ...cur, applying: true, error: undefined },
      },
    }));
    try {
      const result = await ipc.setFilter(fileId, validRules);
      set((s) => {
        const p = s.byFile[fileId] ?? empty;
        return {
          byFile: {
            ...s.byFile,
            [fileId]: {
              ...p,
              applying: false,
              filterId: result.filterId,
              virtualLineCount: result.virtualLineCount,
              lastElapsedMs: result.elapsedMs,
            },
          },
        };
      });
    } catch (err) {
      set((s) => {
        const p = s.byFile[fileId] ?? empty;
        return {
          byFile: {
            ...s.byFile,
            [fileId]: { ...p, applying: false, error: String(err) },
          },
        };
      });
    }
  },
  async clear(fileId) {
    const cur = get().byFile[fileId];
    if (cur?.filterId != null) {
      await ipc.clearFilter(fileId, cur.filterId).catch(() => undefined);
    }
    set((s) => {
      const p = s.byFile[fileId] ?? empty;
      return {
        byFile: {
          ...s.byFile,
          [fileId]: { ...p, filterId: null, virtualLineCount: null },
        },
      };
    });
  },
}));
