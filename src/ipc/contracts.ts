// Mirror of src-tauri/src/types.rs

export type FileId = number;
export type FilterId = number;
export type SearchId = number;

export type Severity = "ERROR" | "WARN" | "INFO" | "DEBUG" | "TRACE";

export interface FileMeta {
  id: FileId;
  path: string;
  name: string;
  sizeBytes: number;
  lineCount: number | null;
  encoding: string;
  lineEnding: string;
  indexing: boolean;
}

export interface Line {
  index: number;
  text: string;
  severity: Severity | null;
  byteLen: number;
}

export type FilterMode = "include" | "exclude";

export interface FilterRule {
  id: string;
  pattern: string;
  mode: FilterMode;
  color: string;
  caseInsensitive: boolean;
  enabled: boolean;
}

export interface SearchFlags {
  caseInsensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export interface Match {
  lineIndex: number;
  byteStart: number;
  byteEnd: number;
}

export interface FolderNode {
  path: string;
  name: string;
  isDir: boolean;
  sizeBytes: number | null;
  mtimeUnixMs: number | null;
  children?: FolderNode[] | null;
  isLogFile: boolean;
}

export interface IndexProgress {
  fileId: FileId;
  indexedBytes: number;
  totalBytes: number;
  linesSoFar: number;
}

export interface IndexReady {
  fileId: FileId;
  lineCount: number;
  elapsedMs: number;
  cached: boolean;
}

export interface SearchBatch {
  searchId: SearchId;
  matches: Match[];
}

export interface SearchDone {
  searchId: SearchId;
  totalMatches: number;
  elapsedMs: number;
  cancelled: boolean;
}

export interface FilterProgress {
  fileId: FileId;
  filterId: FilterId;
  processedLines: number;
  totalLines: number;
  keptSoFar: number;
}

export interface FilterReady {
  fileId: FileId;
  filterId: FilterId;
  virtualLineCount: number;
  elapsedMs: number;
}

export interface FilterResult {
  filterId: FilterId;
  virtualLineCount: number;
  elapsedMs: number;
}
