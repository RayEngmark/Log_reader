use crate::errors::{AppError, AppResult};
use crate::indexer::line_slice;
use crate::types::{FilterMode, FilterRule};
use rayon::prelude::*;
use regex::bytes::{Regex, RegexBuilder};
use std::sync::atomic::{AtomicU64, Ordering};

struct CompiledRules {
    includes: Vec<Regex>,
    excludes: Vec<Regex>,
}

fn compile_rules(rules: &[FilterRule]) -> AppResult<CompiledRules> {
    let mut includes = Vec::new();
    let mut excludes = Vec::new();
    for r in rules.iter().filter(|r| r.enabled) {
        let re = RegexBuilder::new(&r.pattern)
            .case_insensitive(r.case_insensitive)
            .size_limit(32 * 1024 * 1024)
            .build()
            .map_err(|e| AppError::InvalidRegex(format!("rule {}: {}", r.id, e)))?;
        match r.mode {
            FilterMode::Include => includes.push(re),
            FilterMode::Exclude => excludes.push(re),
        }
    }
    Ok(CompiledRules { includes, excludes })
}

/// Build a filtered view mapping over the base line offsets.
/// Returns a `Vec<u32>` of real line indices that pass the filter rules.
pub fn build_filter_view<F>(
    mmap: &[u8],
    offsets: &[u64],
    rules: &[FilterRule],
    on_progress: F,
) -> AppResult<Vec<u32>>
where
    F: Fn(u64, u64, u64) + Send + Sync,
{
    let compiled = compile_rules(rules)?;
    let total = offsets.len() as u64;
    let processed = AtomicU64::new(0);
    let kept = AtomicU64::new(0);

    // If no enabled rules at all, the view is identity — but we still allocate to keep the mapping explicit.
    let result: Vec<u32> = (0..offsets.len() as u32)
        .into_par_iter()
        .filter_map(|i| {
            let bytes = line_slice(mmap, offsets, i as u64);
            let include_ok = compiled.includes.is_empty()
                || compiled.includes.iter().any(|r| r.is_match(bytes));
            let exclude_ok = compiled.excludes.iter().all(|r| !r.is_match(bytes));
            let pass = include_ok && exclude_ok;
            let done = processed.fetch_add(1, Ordering::Relaxed) + 1;
            if pass {
                kept.fetch_add(1, Ordering::Relaxed);
            }
            if done % 262_144 == 0 {
                on_progress(done, total, kept.load(Ordering::Relaxed));
            }
            if pass {
                Some(i)
            } else {
                None
            }
        })
        .collect();
    on_progress(total, total, kept.load(Ordering::Relaxed));
    Ok(result)
}
