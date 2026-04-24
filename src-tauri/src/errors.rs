use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("i/o error: {0}")]
    Io(#[from] std::io::Error),
    #[error("file not found: {0}")]
    NotFound(String),
    #[error("unknown file id: {0}")]
    UnknownFile(u32),
    #[error("unknown filter id: {0}")]
    UnknownFilter(u32),
    #[error("indexing not yet complete for file {0}")]
    IndexNotReady(u32),
    #[error("invalid regex: {0}")]
    InvalidRegex(String),
    #[error("{0}")]
    Other(String),
}

impl Serialize for AppError {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&self.to_string())
    }
}

impl From<regex::Error> for AppError {
    fn from(value: regex::Error) -> Self {
        AppError::InvalidRegex(value.to_string())
    }
}

impl From<anyhow::Error> for AppError {
    fn from(value: anyhow::Error) -> Self {
        AppError::Other(value.to_string())
    }
}

pub type AppResult<T> = std::result::Result<T, AppError>;
