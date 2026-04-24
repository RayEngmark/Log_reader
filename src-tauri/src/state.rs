use crate::encoding::Encoding;
use crate::types::{FileId, FilterId, FilterRule, SearchId};
use dashmap::DashMap;
use memmap2::Mmap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU32};
use std::sync::Arc;

pub struct AppState {
    pub next_file_id: AtomicU32,
    pub next_filter_id: AtomicU32,
    pub next_search_id: AtomicU32,
    pub files: DashMap<FileId, Arc<FileState>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            next_file_id: AtomicU32::new(1),
            next_filter_id: AtomicU32::new(1),
            next_search_id: AtomicU32::new(1),
            files: DashMap::new(),
        }
    }
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}

pub struct FileState {
    pub id: FileId,
    pub path: PathBuf,
    pub display_name: String,
    pub mmap: Arc<Mmap>,
    pub offsets: Arc<Vec<u64>>,
    pub encoding: Encoding,
    pub line_ending: &'static str,
    pub size_bytes: u64,
    pub filters: DashMap<FilterId, Arc<FilterView>>,
    pub cancel_searches: DashMap<SearchId, Arc<AtomicBool>>,
}

pub struct FilterView {
    pub id: FilterId,
    #[allow(dead_code)]
    pub rules: Vec<FilterRule>,
    pub mapping: Vec<u32>,
}
