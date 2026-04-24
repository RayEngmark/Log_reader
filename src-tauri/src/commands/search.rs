use crate::errors::AppError;
use crate::searcher::{build_regex, run_search};
use crate::state::AppState;
use crate::types::{FileId, SearchBatch, SearchDone, SearchFlags, SearchId};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Instant;
use tauri::{AppHandle, Emitter, State};

const BATCH_SIZE: usize = 500;

#[tauri::command]
pub async fn search(
    file_id: FileId,
    pattern: String,
    flags: SearchFlags,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<SearchId, AppError> {
    let fs = state
        .files
        .get(&file_id)
        .ok_or(AppError::UnknownFile(file_id))?
        .clone();
    let re = build_regex(&pattern, flags.case_insensitive, flags.whole_word)?;
    let search_id = state.next_search_id.fetch_add(1, Ordering::Relaxed);
    let cancel = Arc::new(AtomicBool::new(false));
    fs.cancel_searches.insert(search_id, cancel.clone());

    let app2 = app.clone();
    let fs2 = fs.clone();
    let cancel2 = cancel.clone();

    tokio::task::spawn_blocking(move || {
        let start = Instant::now();
        let mmap = fs2.mmap.clone();
        let offsets = fs2.offsets.clone();
        let total = run_search(
            &mmap,
            &offsets,
            &re,
            &cancel2,
            BATCH_SIZE,
            |batch| {
                let _ = app2.emit(
                    "search-match",
                    SearchBatch {
                        search_id,
                        matches: batch,
                    },
                );
            },
        );
        let _ = app2.emit(
            "search-done",
            SearchDone {
                search_id,
                total_matches: total,
                elapsed_ms: start.elapsed().as_millis() as u64,
                cancelled: cancel2.load(Ordering::Relaxed),
            },
        );
        fs2.cancel_searches.remove(&search_id);
    });

    Ok(search_id)
}

#[tauri::command]
pub async fn cancel_search(
    file_id: FileId,
    search_id: SearchId,
    state: State<'_, AppState>,
) -> Result<(), AppError> {
    let fs = state
        .files
        .get(&file_id)
        .ok_or(AppError::UnknownFile(file_id))?
        .clone();
    if let Some(flag) = fs.cancel_searches.get(&search_id) {
        flag.store(true, Ordering::Relaxed);
    }
    Ok(())
}
