use crate::errors::AppResult;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

/// Build a line-offset index over `mmap`.
/// `offsets[i]` is the byte offset where line `i` starts.
/// Emits progress via `on_progress(bytes_done, lines_so_far)`.
pub fn build_index<F: FnMut(u64, u64)>(mmap: &[u8], mut on_progress: F) -> Vec<u64> {
    let mut offsets: Vec<u64> = Vec::with_capacity((mmap.len() / 80).max(16));
    if mmap.is_empty() {
        return offsets;
    }
    offsets.push(0);
    let mut last_emit: u64 = 0;
    const EMIT_EVERY: u64 = 16 * 1024 * 1024;
    for pos in memchr::memchr_iter(b'\n', mmap) {
        offsets.push((pos + 1) as u64);
        let bytes_done = (pos + 1) as u64;
        if bytes_done - last_emit >= EMIT_EVERY {
            on_progress(bytes_done, offsets.len() as u64);
            last_emit = bytes_done;
        }
    }
    // If the file ends with '\n', the last pushed offset equals the file length.
    // That would mean a phantom empty line after the final newline — drop it.
    if offsets.last().copied() == Some(mmap.len() as u64) {
        offsets.pop();
    }
    on_progress(mmap.len() as u64, offsets.len() as u64);
    offsets
}

/// Returns the usable byte slice for line `index` within `mmap`, stripping CRLF/LF terminators.
pub fn line_slice<'a>(mmap: &'a [u8], offsets: &[u64], index: u64) -> &'a [u8] {
    let i = index as usize;
    let start = offsets[i] as usize;
    let end_raw = offsets.get(i + 1).copied().unwrap_or(mmap.len() as u64) as usize;
    let mut end = end_raw.min(mmap.len());
    // Interior lines: end_raw points just past the '\n', so drop it.
    if i + 1 < offsets.len() && end > start {
        end -= 1;
    }
    // CRLF: also strip '\r'.
    if end > start && mmap[end - 1] == b'\r' {
        end -= 1;
    }
    &mmap[start..end]
}

// --- Sidecar index cache -------------------------------------------------

pub fn cache_dir() -> PathBuf {
    let base = local_data_dir();
    base.join("log-reader").join("index")
}

fn local_data_dir() -> PathBuf {
    if let Ok(appdata) = std::env::var("LOCALAPPDATA") {
        return PathBuf::from(appdata);
    }
    if let Ok(home) = std::env::var("USERPROFILE") {
        return PathBuf::from(home).join("AppData").join("Local");
    }
    PathBuf::from(".")
}

/// Cache key derived from path + size + mtime + first 64 KB content hash.
pub fn cache_key(path: &Path, head: &[u8], size: u64, mtime: Option<SystemTime>) -> String {
    let mut hasher = blake3::Hasher::new();
    hasher.update(&size.to_le_bytes());
    if let Some(t) = mtime {
        if let Ok(d) = t.duration_since(SystemTime::UNIX_EPOCH) {
            hasher.update(&(d.as_millis() as u128).to_le_bytes());
        }
    }
    hasher.update(path.to_string_lossy().as_bytes());
    hasher.update(head);
    hasher.finalize().to_hex().to_string()
}

pub fn cache_path_for(key: &str) -> PathBuf {
    cache_dir().join(format!("{key}.lridx"))
}

pub fn save_index_cache(key: &str, offsets: &[u64]) -> AppResult<()> {
    std::fs::create_dir_all(cache_dir())?;
    let path = cache_path_for(key);
    let tmp = path.with_extension("lridx.tmp");
    {
        let mut f = std::fs::File::create(&tmp)?;
        use std::io::Write;
        for &o in offsets {
            f.write_all(&o.to_le_bytes())?;
        }
        f.sync_data()?;
    }
    let _ = std::fs::remove_file(&path);
    std::fs::rename(&tmp, &path)?;
    Ok(())
}

pub fn load_index_cache(key: &str, expected_file_size: u64) -> Option<Vec<u64>> {
    let path = cache_path_for(key);
    let bytes = std::fs::read(&path).ok()?;
    if bytes.len() % 8 != 0 {
        return None;
    }
    let mut offsets = Vec::with_capacity(bytes.len() / 8);
    for chunk in bytes.chunks_exact(8) {
        let arr: [u8; 8] = chunk.try_into().ok()?;
        offsets.push(u64::from_le_bytes(arr));
    }
    if offsets.iter().any(|&o| o > expected_file_size) {
        return None;
    }
    Some(offsets)
}
