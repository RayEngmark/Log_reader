use crate::errors::{AppError, AppResult};
use crate::types::FolderNode;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

const LOG_EXTENSIONS: &[&str] = &["log", "txt", "out", "err", "trace"];

fn is_log_ext(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .map(|e| LOG_EXTENSIONS.iter().any(|x| x.eq_ignore_ascii_case(e)))
        .unwrap_or(false)
}

fn file_name_string(path: &Path) -> String {
    path.file_name()
        .and_then(|n| n.to_str())
        .unwrap_or_else(|| path.to_str().unwrap_or("?"))
        .to_string()
}

fn read_dir_entries(dir: &Path) -> AppResult<Vec<FolderNode>> {
    let mut entries: Vec<FolderNode> = Vec::new();
    for e in std::fs::read_dir(dir)? {
        let Ok(entry) = e else { continue };
        let path = entry.path();
        let md = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };
        if md.file_type().is_symlink() {
            continue;
        }
        let is_dir = md.is_dir();
        let size_bytes = if is_dir { None } else { Some(md.len()) };
        let mtime_unix_ms = md
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as i64);
        entries.push(FolderNode {
            path: path.to_string_lossy().into_owned(),
            name: file_name_string(&path),
            is_dir,
            size_bytes,
            mtime_unix_ms,
            children: None,
            is_log_file: !is_dir && is_log_ext(&path),
        });
    }
    // Dirs first, then by name, case-insensitive.
    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });
    Ok(entries)
}

#[tauri::command]
pub async fn open_folder(path: String) -> Result<FolderNode, AppError> {
    let p = PathBuf::from(&path);
    let md = std::fs::metadata(&p).map_err(|_| AppError::NotFound(path.clone()))?;
    if !md.is_dir() {
        return Err(AppError::Other(format!("Not a directory: {}", path)));
    }
    let children = read_dir_entries(&p)?;
    Ok(FolderNode {
        path: p.to_string_lossy().into_owned(),
        name: file_name_string(&p),
        is_dir: true,
        size_bytes: None,
        mtime_unix_ms: None,
        children: Some(children),
        is_log_file: false,
    })
}

#[tauri::command]
pub async fn expand_folder(path: String) -> Result<Vec<FolderNode>, AppError> {
    let p = PathBuf::from(&path);
    let md = std::fs::metadata(&p).map_err(|_| AppError::NotFound(path.clone()))?;
    if !md.is_dir() {
        return Err(AppError::Other(format!("Not a directory: {}", path)));
    }
    read_dir_entries(&p)
}
