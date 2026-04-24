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

### Quick start (prerequisites already installed)

```bash
git clone https://github.com/RayEngmark/Log_reader.git
cd Log_reader
npm install
npm run tauri dev
```

The first `npm run tauri dev` takes **3-5 minutes** (one-time: downloads ~150 Rust crates and compiles them). Subsequent runs are incremental (3-10 s).

### Full setup on a fresh Windows 11 machine

Run these in PowerShell, then restart the shell so `PATH` picks up `cargo` and `node`:

```powershell
# 1. Rust toolchain (stable, MSVC)
winget install --id Rustlang.Rustup -e --accept-source-agreements --accept-package-agreements

# 2. Microsoft C++ Build Tools (required as the Rust linker on Windows)
winget install --id Microsoft.VisualStudio.2022.BuildTools -e `
  --accept-source-agreements --accept-package-agreements `
  --override "--passive --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --add Microsoft.VisualStudio.Component.Windows11SDK.22621"

# 3. Node.js LTS (skip if you already have Node 20+)
winget install --id OpenJS.NodeJS.LTS -e

# 4. Verify (in a new shell)
rustc --version
cargo --version
node --version
```

WebView2 runtime is preinstalled on Windows 11. On Windows 10 pre-21H2, install the Evergreen Bootstrapper from https://developer.microsoft.com/microsoft-edge/webview2/ first.

Then clone and run:

```bash
git clone https://github.com/RayEngmark/Log_reader.git
cd Log_reader
npm install
npm run tauri dev
```

### Sample data

Generate a realistic dummy logs tree to exercise the app:

```bash
node scripts/generate_samples.mjs
# → %USERPROFILE%\Documents\log-reader-samples
```

Inside Log Reader, click **Open Folder…** and pick that path.

### Release build

```bash
npm run tauri build
```

Produces:
- Standalone binary: `src-tauri\target\release\log-reader.exe`
- NSIS installer: `src-tauri\target\release\bundle\nsis\Log Reader_<version>_x64-setup.exe`

For an MSI too: `npm run tauri build -- --bundles nsis,msi` (Tauri downloads WiX automatically on first run).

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
