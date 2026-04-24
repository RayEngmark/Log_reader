import { create } from "zustand";
import type { FileId, FileMeta } from "../ipc/contracts";
import { ipc } from "../ipc/client";

interface FilesState {
  openFiles: FileMeta[];
  activeFileId: FileId | null;
  opening: boolean;
  openPath: (path: string) => Promise<FileMeta | null>;
  closeFile: (id: FileId) => Promise<void>;
  setActive: (id: FileId | null) => void;
  updateMeta: (id: FileId, patch: Partial<FileMeta>) => void;
}

export const useFilesStore = create<FilesState>((set, get) => ({
  openFiles: [],
  activeFileId: null,
  opening: false,
  async openPath(path) {
    const existing = get().openFiles.find((f) => f.path === path);
    if (existing) {
      set({ activeFileId: existing.id });
      return existing;
    }
    set({ opening: true });
    try {
      const meta = await ipc.openFile(path);
      set((s) => ({
        openFiles: [...s.openFiles, meta],
        activeFileId: meta.id,
        opening: false,
      }));
      return meta;
    } catch (err) {
      set({ opening: false });
      console.error("open_file failed", err);
      return null;
    }
  },
  async closeFile(id) {
    await ipc.closeFile(id).catch(() => undefined);
    set((s) => {
      const openFiles = s.openFiles.filter((f) => f.id !== id);
      const activeFileId =
        s.activeFileId === id
          ? (openFiles[openFiles.length - 1]?.id ?? null)
          : s.activeFileId;
      return { openFiles, activeFileId };
    });
  },
  setActive(id) {
    set({ activeFileId: id });
  },
  updateMeta(id, patch) {
    set((s) => ({
      openFiles: s.openFiles.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  },
}));

export const useActiveFile = (): FileMeta | null => {
  const active = useFilesStore((s) => s.activeFileId);
  const files = useFilesStore((s) => s.openFiles);
  return files.find((f) => f.id === active) ?? null;
};
