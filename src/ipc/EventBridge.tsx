import { useEffect } from "react";
import { appEvents } from "./events";
import { useFilesStore } from "../state/filesStore";
import { useSearchStore } from "../state/searchStore";

/**
 * Subscribes once to all Tauri backend events and routes them into Zustand stores.
 * Mount exactly once near the root of the app.
 */
export function EventBridge() {
  useEffect(() => {
    const unlisteners: Array<() => void> = [];
    let cancelled = false;

    (async () => {
      const a = await appEvents.onIndexReady((p) => {
        useFilesStore.getState().updateMeta(p.fileId, {
          lineCount: p.lineCount,
          indexing: false,
        });
      });
      const b = await appEvents.onSearchMatch((p) => {
        // We don't know which fileId this belongs to from the event alone, so map via search store.
        const state = useSearchStore.getState();
        for (const [fidStr, per] of Object.entries(state.byFile)) {
          if (per.searchId === p.searchId) {
            state.appendMatches(Number(fidStr), p.searchId, p.matches);
            return;
          }
        }
      });
      const c = await appEvents.onSearchDone((p) => {
        const state = useSearchStore.getState();
        for (const [fidStr, per] of Object.entries(state.byFile)) {
          if (per.searchId === p.searchId) {
            state.markDone(Number(fidStr), p.searchId, p.elapsedMs, p.cancelled);
            return;
          }
        }
      });
      if (cancelled) {
        a();
        b();
        c();
        return;
      }
      unlisteners.push(a, b, c);
    })();

    return () => {
      cancelled = true;
      for (const u of unlisteners) u();
    };
  }, []);

  return null;
}
