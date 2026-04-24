use crate::encoding::{decode_line, detect_encoding, detect_line_ending};
use crate::errors::{AppError, AppResult};
use crate::indexer::{
    build_index, cache_key, line_slice, load_index_cache, save_index_cache,
};
use crate::severity::classify;
use crate::state::{AppState, FileState};
use crate::types::{FileId, FileMeta, IndexProgress, IndexReady, Line};
use memmap2::Mmap;
use std::path::PathBuf;
use std::sync::atomic::Ordering;
use std::sync::Arc;
use std::time::Instant;
use tauri::{AppHandle, Emitter, State};

#[tauri::command]
pub async fn open_file(
    path: String,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<FileMeta, AppError> {
    let p = PathBuf::from(&path);
    let file = std::fs::File::open(&p).map_err(|_| AppError::NotFound(path.clone()))?;
    let md = file.metadata()?;
    if md.is_dir() {
        return Err(AppError::Other(format!("Is a directory: {}", path)));
    }
    let size_bytes = md.len();
    let mtime = md.modified().ok();

    // SAFETY: We keep the Mmap alive in FileState for as long as we read from it.
    // We do not mutate the underlying file. If the file is mutated externally, we accept
    // that undefined behavior is possible; add file-watching in v2 to detect this.
    let mmap = unsafe { Mmap::map(&file)? };
    let head = &mmap[..mmap.len().min(65536)];
    let encoding = detect_encoding(head);
    let line_ending = detect_line_ending(head);

    let file_id = state.next_file_id.fetch_add(1, Ordering::Relaxed);
    let start = Instant::now();

    // Try sidecar cache first.
    let key = cache_key(&p, head, size_bytes, mtime);
    let cached = load_index_cache(&key, size_bytes);
    let (offsets, was_cached) = match cached {
        Some(v) => (v, true),
        None => {
            let app_for_progress = app.clone();
            let offsets = build_index(&mmap, |bytes_done, lines_so_far| {
                let _ = app_for_progress.emit(
                    "index-progress",
                    IndexProgress {
                        file_id,
                        indexed_bytes: bytes_done,
                        total_bytes: size_bytes,
                        lines_so_far,
                    },
                );
            });
            let _ = save_index_cache(&key, &offsets);
            (offsets, false)
        }
    };
    let line_count = offsets.len() as u64;

    let display_name = p
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(&path)
        .to_string();

    let file_state = Arc::new(FileState {
        id: file_id,
        path: p.clone(),
        display_name: display_name.clone(),
        mmap: Arc::new(mmap),
        offsets: Arc::new(offsets),
        encoding,
        line_ending,
        size_bytes,
        filters: Default::default(),
        cancel_searches: Default::default(),
    });
    state.files.insert(file_id, file_state);

    let elapsed_ms = start.elapsed().as_millis() as u64;
    let _ = app.emit(
        "index-ready",
        IndexReady {
            file_id,
            line_count,
            elapsed_ms,
            cached: was_cached,
        },
    );

    Ok(FileMeta {
        id: file_id,
        path: p.to_string_lossy().into_owned(),
        name: display_name,
        size_bytes,
        line_count: Some(line_count),
        encoding: encoding.as_str().to_string(),
        line_ending: line_ending.to_string(),
        indexing: false,
    })
}

#[tauri::command]
pub async fn close_file(file_id: FileId, state: State<'_, AppState>) -> Result<(), AppError> {
    state.files.remove(&file_id);
    Ok(())
}

#[tauri::command]
pub async fn read_lines(
    file_id: FileId,
    start: u64,
    count: u32,
    state: State<'_, AppState>,
) -> Result<Vec<Line>, AppError> {
    let fs = state
        .files
        .get(&file_id)
        .ok_or(AppError::UnknownFile(file_id))?
        .clone();
    let total = fs.offsets.len() as u64;
    if start >= total || count == 0 {
        return Ok(Vec::new());
    }
    let end = (start + count as u64).min(total);
    let mut out: Vec<Line> = Vec::with_capacity((end - start) as usize);
    for i in start..end {
        let bytes = line_slice(&fs.mmap, &fs.offsets, i);
        let text = decode_line(bytes, fs.encoding).into_owned();
        let severity = classify(&text);
        out.push(Line {
            index: i,
            text,
            severity,
            byte_len: bytes.len() as u32,
        });
    }
    Ok(out)
}

/// Read lines by real indices (used when a filter view selects non-contiguous lines).
pub fn read_lines_by_indices(fs: &FileState, indices: &[u32]) -> AppResult<Vec<Line>> {
    let mut out: Vec<Line> = Vec::with_capacity(indices.len());
    let total = fs.offsets.len() as u64;
    for &raw in indices {
        let i = raw as u64;
        if i >= total {
            continue;
        }
        let bytes = line_slice(&fs.mmap, &fs.offsets, i);
        let text = decode_line(bytes, fs.encoding).into_owned();
        let severity = classify(&text);
        out.push(Line {
            index: i,
            text,
            severity,
            byte_len: bytes.len() as u32,
        });
    }
    Ok(out)
}
