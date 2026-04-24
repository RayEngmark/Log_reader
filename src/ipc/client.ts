import { invoke } from "@tauri-apps/api/core";
import type {
  FileId,
  FileMeta,
  FilterId,
  FilterResult,
  FilterRule,
  FolderNode,
  Line,
  SearchFlags,
  SearchId,
} from "./contracts";

export const ipc = {
  openFolder: (path: string) => invoke<FolderNode>("open_folder", { path }),
  expandFolder: (path: string) => invoke<FolderNode[]>("expand_folder", { path }),

  openFile: (path: string) => invoke<FileMeta>("open_file", { path }),
  closeFile: (fileId: FileId) => invoke<void>("close_file", { fileId }),
  readLines: (fileId: FileId, start: number, count: number) =>
    invoke<Line[]>("read_lines", { fileId, start, count }),

  search: (fileId: FileId, pattern: string, flags: SearchFlags) =>
    invoke<SearchId>("search", { fileId, pattern, flags }),
  cancelSearch: (fileId: FileId, searchId: SearchId) =>
    invoke<void>("cancel_search", { fileId, searchId }),

  setFilter: (fileId: FileId, rules: FilterRule[]) =>
    invoke<FilterResult>("set_filter", { fileId, rules }),
  clearFilter: (fileId: FileId, filterId: FilterId) =>
    invoke<void>("clear_filter", { fileId, filterId }),
  readFilteredLines: (fileId: FileId, filterId: FilterId, start: number, count: number) =>
    invoke<Line[]>("read_filtered_lines", { fileId, filterId, start, count }),
};
