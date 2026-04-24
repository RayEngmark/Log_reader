use crate::commands::file::read_lines_by_indices;
use crate::errors::AppError;
use crate::filter::build_filter_view;
use crate::state::{AppState, FilterView};
use crate::types::{FileId, FilterId, FilterProgress, FilterReady, FilterRule, Line};
use serde::Serialize;
use std::sync::atomic::Ordering;
use std::sync::Arc;
use std::time::Instant;
use tauri::{AppHandle, Emitter, State};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FilterResult {
    pub filter_id: FilterId,
    pub virtual_line_count: u64,
    pub elapsed_ms: u64,
}

#[tauri::command]
pub async fn set_filter(
    file_id: FileId,
    rules: Vec<FilterRule>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<FilterResult, AppError> {
    let fs = state
        .files
        .get(&file_id)
        .ok_or(AppError::UnknownFile(file_id))?
        .clone();
    let filter_id = state.next_filter_id.fetch_add(1, Ordering::Relaxed);
    let app2 = app.clone();
    let fs2 = fs.clone();
    let rules2 = rules.clone();

    let mapping = tokio::task::spawn_blocking(move || {
        let start = Instant::now();
        let mmap = fs2.mmap.clone();
        let offsets = fs2.offsets.clone();
        let mapping = build_filter_view(&mmap, &offsets, &rules2, |processed, total, kept| {
            let _ = app2.emit(
                "filter-progress",
                FilterProgress {
                    file_id,
                    filter_id,
                    processed_lines: processed,
                    total_lines: total,
                    kept_so_far: kept,
                },
            );
        });
        (mapping, start.elapsed())
    })
    .await
    .map_err(|e| AppError::Other(e.to_string()))?;

    let (mapping, elapsed) = match mapping {
        (Ok(m), e) => (m, e),
        (Err(err), _) => return Err(err),
    };
    let virtual_line_count = mapping.len() as u64;
    let view = Arc::new(FilterView {
        id: filter_id,
        rules,
        mapping,
    });
    fs.filters.insert(filter_id, view);

    let elapsed_ms = elapsed.as_millis() as u64;
    let _ = app.emit(
        "filter-ready",
        FilterReady {
            file_id,
            filter_id,
            virtual_line_count,
            elapsed_ms,
        },
    );

    Ok(FilterResult {
        filter_id,
        virtual_line_count,
        elapsed_ms,
    })
}

#[tauri::command]
pub async fn clear_filter(
    file_id: FileId,
    filter_id: FilterId,
    state: State<'_, AppState>,
) -> Result<(), AppError> {
    if let Some(fs) = state.files.get(&file_id) {
        fs.filters.remove(&filter_id);
    }
    Ok(())
}

#[tauri::command]
pub async fn read_filtered_lines(
    file_id: FileId,
    filter_id: FilterId,
    start: u64,
    count: u32,
    state: State<'_, AppState>,
) -> Result<Vec<Line>, AppError> {
    let fs = state
        .files
        .get(&file_id)
        .ok_or(AppError::UnknownFile(file_id))?
        .clone();
    let view = fs
        .filters
        .get(&filter_id)
        .ok_or(AppError::UnknownFilter(filter_id))?
        .clone();
    let total = view.mapping.len() as u64;
    if start >= total || count == 0 {
        return Ok(Vec::new());
    }
    let end = (start + count as u64).min(total);
    let slice = &view.mapping[start as usize..end as usize];
    read_lines_by_indices(&fs, slice)
}
