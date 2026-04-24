import { useEffect } from "react";
import { pickFolder, pickLogFile } from "../lib/dialog";
import { useFilesStore } from "../state/filesStore";
import { useFolderStore } from "../state/folderStore";
import { useSearchStore } from "../state/searchStore";
import { useSettingsStore } from "../state/settingsStore";

/**
 * Install global keyboard shortcuts. Mount once near the root (already mounted via AppShell).
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");

      // Ctrl+O: open file
      if (mod && !e.shiftKey && e.key.toLowerCase() === "o" && !e.altKey) {
        e.preventDefault();
        void (async () => {
          const p = await pickLogFile();
          if (p) await useFilesStore.getState().openPath(p);
        })();
        return;
      }
      // Ctrl+K Ctrl+O: open folder (approx — just Ctrl+Shift+O here)
      if (mod && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        void (async () => {
          const p = await pickFolder();
          if (p) await useFolderStore.getState().openFolder(p);
        })();
        return;
      }
      // Ctrl+F: focus search input
      if (mod && !e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        useSettingsStore.setState({ showDetailPanel: true });
        requestAnimationFrame(() => {
          const input = document.querySelector<HTMLInputElement>(
            'input[aria-label="Search pattern"]',
          );
          input?.focus();
          input?.select();
        });
        return;
      }
      // F3 / Shift+F3: next/prev match
      if (e.key === "F3") {
        e.preventDefault();
        const fileId = useFilesStore.getState().activeFileId;
        if (fileId != null) {
          useSearchStore.getState().goTo(fileId, e.shiftKey ? -1 : 1);
        }
        return;
      }
      // Ctrl+W: close active tab
      if (mod && e.key.toLowerCase() === "w") {
        e.preventDefault();
        const fileId = useFilesStore.getState().activeFileId;
        if (fileId != null) {
          void useFilesStore.getState().closeFile(fileId);
        }
        return;
      }
      // Ctrl+Tab: cycle tabs (forward); Ctrl+Shift+Tab: backward
      if (mod && e.key === "Tab") {
        e.preventDefault();
        const { openFiles, activeFileId, setActive } = useFilesStore.getState();
        if (openFiles.length < 2 || activeFileId == null) return;
        const idx = openFiles.findIndex((f) => f.id === activeFileId);
        const next = e.shiftKey
          ? (idx - 1 + openFiles.length) % openFiles.length
          : (idx + 1) % openFiles.length;
        setActive(openFiles[next].id);
        return;
      }
      // Escape: blur search input, clear rowActive (basic)
      if (e.key === "Escape" && inInput && target?.getAttribute("aria-label") === "Search pattern") {
        (target as HTMLInputElement).blur();
        return;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}
