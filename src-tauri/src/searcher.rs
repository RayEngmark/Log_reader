use crate::errors::{AppError, AppResult};
use crate::types::Match;
use regex::bytes::{Regex, RegexBuilder};
use std::sync::atomic::{AtomicBool, Ordering};

pub fn build_regex(pattern: &str, case_insensitive: bool, whole_word: bool) -> AppResult<Regex> {
    let effective = if whole_word {
        format!(r"\b(?:{})\b", pattern)
    } else {
        pattern.to_string()
    };
    RegexBuilder::new(&effective)
        .case_insensitive(case_insensitive)
        .unicode(true)
        .size_limit(32 * 1024 * 1024)
        .build()
        .map_err(|e| AppError::InvalidRegex(e.to_string()))
}

/// Search the entire mmap for matches, converting absolute byte positions into
/// per-line byte ranges using the offsets index. `on_batch` is called with chunks of matches,
/// `should_cancel` lets the caller abort early.
pub fn run_search<F>(
    mmap: &[u8],
    offsets: &[u64],
    re: &Regex,
    cancel: &AtomicBool,
    batch_size: usize,
    mut on_batch: F,
) -> u64
where
    F: FnMut(Vec<Match>),
{
    let mut total: u64 = 0;
    let mut batch: Vec<Match> = Vec::with_capacity(batch_size);
    for m in re.find_iter(mmap) {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        let abs_start = m.start();
        let abs_end = m.end();
        let line_idx = match offsets.binary_search(&(abs_start as u64)) {
            Ok(i) => i,
            Err(i) => i.saturating_sub(1),
        };
        let line_start = offsets[line_idx] as usize;
        let next_line_start = offsets
            .get(line_idx + 1)
            .copied()
            .unwrap_or(mmap.len() as u64) as usize;
        // Clamp end to the end of this line (excluding trailing '\n').
        let line_content_end = next_line_start.saturating_sub(if line_idx + 1 < offsets.len() { 1 } else { 0 });
        let clamped_end = abs_end.min(line_content_end);
        let byte_start = (abs_start - line_start) as u32;
        let byte_end = (clamped_end - line_start) as u32;
        if byte_end <= byte_start {
            continue;
        }
        batch.push(Match {
            line_index: line_idx as u64,
            byte_start,
            byte_end,
        });
        total += 1;
        if batch.len() >= batch_size {
            on_batch(std::mem::take(&mut batch));
            batch.reserve(batch_size);
        }
    }
    if !batch.is_empty() {
        on_batch(batch);
    }
    total
}
