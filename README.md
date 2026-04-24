# Log Reader

A desktop log-file browser that turns a folder of `.log` / `.txt` files into a readable, searchable, filterable view. Built to look and feel like a traditional enterprise desktop tool (VS Code / JetBrains aesthetic), not a stylized dashboard.

## Why

Downloading a log bundle typically drops dozens of files into a folder in Windows Explorer. Double-clicking opens Notepad; finding an `ERROR` line means scrolling or `Ctrl+F` through each file in turn. Log Reader puts the folder tree on the left, opens files in tabs, renders them through a virtualized view that stays smooth on large files, and layers search, filtering, and severity coloring on top.

## Stack

- **Frontend**: React 19 + TypeScript, Vite, Zustand state, `@tanstack/react-virtual` for virtualization, plain CSS Modules + design tokens.
- **Backend**: Rust (Tauri 2). `memmap2` + `memchr` for the line-offset index, `regex` / `regex::bytes` for search and filter rules, `rayon` for parallel filter view builds, `blake3` for the sidecar cache key, `encoding_rs` for non-UTF-8 fallback.

## Features

- Folder tree with lazy expansion; file-extension hinting for `.log` / `.txt` / `.out` / `.err` / `.trace`.
- Multi-file tabs (`Ctrl+Tab`, `Ctrl+W`, middle-click close).
- Virtualized log rendering with a fixed-row monospace view; CRLF / LF / mixed detection, UTF-8 / UTF-16 / Latin-1 sniffing.
- Auto-detected severity with a 3 px colored bar per line (ERROR / WARN / INFO / DEBUG / TRACE).
- Regex search with streamed match batches, `N / M` counter, `F3` / `Shift+F3` navigation, inline highlight with an active-match style.
- Compositional filter rules: any number of include / exclude patterns with per-rule color, case-insensitive toggle, enable/disable — applied in parallel over the offset index.
- Sidecar index cache (`%LOCALAPPDATA%\log-reader\index\*.lridx`) — reopening a file skips the scan when size + mtime + header-hash match.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+O` | Open file |
| `Ctrl+Shift+O` | Open folder |
| `Ctrl+F` | Focus search |
| `Enter` / `Shift+Enter` | Next / previous match (in search box) |
| `F3` / `Shift+F3` | Next / previous match (anywhere) |
| `Ctrl+W` | Close active tab |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Cycle tabs |

## Getting started

Prerequisites: Node 20+, Rust stable, Microsoft C++ Build Tools (on Windows).

```bash
npm install
npm run tauri dev       # run in dev mode
npm run tauri build     # build a release binary + installer
```

Generate a tree of sample logs to exercise the app:

```bash
node scripts/generate_samples.mjs
# → %USERPROFILE%\Documents\log-reader-samples
```

## Project layout

```
log-reader/
  src/                           React + TS frontend
    components/                  AppShell, Toolbar, Sidebar, Tabs, LogView, Panels, StatusBar
    ipc/                         Typed invoke + event wrappers, Rust-type mirrors
    state/                       Zustand stores (files, folder, search, filter, settings)
    hooks/                       Keyboard shortcuts
    lib/                         Icons, dialog helpers, formatters
    styles/                      Design tokens + reset
  src-tauri/                     Rust backend
    src/
      commands/                  Tauri command handlers (folder, file, search, filter)
      indexer.rs                 Line-offset index + sidecar cache
      searcher.rs                Regex search + streamed match batches
      filter.rs                  Rule compiler + parallel view builder
      severity.rs                Default severity regex set
      encoding.rs                BOM / line-ending / charset detection
      state.rs                   AppState, FileState
      types.rs                   IPC contract types (mirrored in src/ipc/contracts.ts)
  scripts/
    generate_samples.mjs         Dummy logs tree generator
```

## Roadmap

- Background indexing with a progress event pipe — already wired on the Rust side; switch `open_file` to return immediately and do the scan in `spawn_blocking`.
- Tail / live-follow on open files (`notify` crate).
- Bookmarks, timeline minimap, timestamp parsing + time-range filter.
- Saved sessions, command palette, MSI installer via `tauri build --bundles msi`.

## License

MIT.
