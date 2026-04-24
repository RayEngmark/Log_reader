import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  FilterProgress,
  FilterReady,
  IndexProgress,
  IndexReady,
  SearchBatch,
  SearchDone,
} from "./contracts";

export const appEvents = {
  onIndexProgress: (cb: (p: IndexProgress) => void): Promise<UnlistenFn> =>
    listen<IndexProgress>("index-progress", (e) => cb(e.payload)),
  onIndexReady: (cb: (p: IndexReady) => void): Promise<UnlistenFn> =>
    listen<IndexReady>("index-ready", (e) => cb(e.payload)),
  onSearchMatch: (cb: (p: SearchBatch) => void): Promise<UnlistenFn> =>
    listen<SearchBatch>("search-match", (e) => cb(e.payload)),
  onSearchDone: (cb: (p: SearchDone) => void): Promise<UnlistenFn> =>
    listen<SearchDone>("search-done", (e) => cb(e.payload)),
  onFilterProgress: (cb: (p: FilterProgress) => void): Promise<UnlistenFn> =>
    listen<FilterProgress>("filter-progress", (e) => cb(e.payload)),
  onFilterReady: (cb: (p: FilterReady) => void): Promise<UnlistenFn> =>
    listen<FilterReady>("filter-ready", (e) => cb(e.payload)),
};
