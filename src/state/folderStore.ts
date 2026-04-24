import { create } from "zustand";
import type { FolderNode } from "../ipc/contracts";
import { ipc } from "../ipc/client";

interface FolderState {
  root: FolderNode | null;
  expanded: Set<string>;
  childrenByPath: Record<string, FolderNode[] | undefined>;
  openFolder: (path: string) => Promise<void>;
  toggleExpanded: (path: string) => Promise<void>;
  closeFolder: () => void;
}

export const useFolderStore = create<FolderState>((set, get) => ({
  root: null,
  expanded: new Set(),
  childrenByPath: {},
  async openFolder(path) {
    try {
      const root = await ipc.openFolder(path);
      set({
        root,
        expanded: new Set([root.path]),
        childrenByPath: { [root.path]: root.children ?? [] },
      });
    } catch (err) {
      console.error("open_folder failed", err);
    }
  },
  async toggleExpanded(path) {
    const { expanded, childrenByPath } = get();
    const nextExpanded = new Set(expanded);
    if (expanded.has(path)) {
      nextExpanded.delete(path);
      set({ expanded: nextExpanded });
      return;
    }
    nextExpanded.add(path);
    if (childrenByPath[path] === undefined) {
      try {
        const kids = await ipc.expandFolder(path);
        set({
          expanded: nextExpanded,
          childrenByPath: { ...childrenByPath, [path]: kids },
        });
      } catch (err) {
        console.error("expand_folder failed", err);
      }
      return;
    }
    set({ expanded: nextExpanded });
  },
  closeFolder() {
    set({ root: null, expanded: new Set(), childrenByPath: {} });
  },
}));
