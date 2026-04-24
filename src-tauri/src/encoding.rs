use std::borrow::Cow;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Encoding {
    Utf8,
    Utf8Bom,
    Utf16Le,
    Utf16Be,
    Latin1,
}

impl Encoding {
    pub fn as_str(self) -> &'static str {
        match self {
            Encoding::Utf8 => "utf-8",
            Encoding::Utf8Bom => "utf-8-bom",
            Encoding::Utf16Le => "utf-16le",
            Encoding::Utf16Be => "utf-16be",
            Encoding::Latin1 => "latin-1",
        }
    }

    pub fn bom_len(self) -> usize {
        match self {
            Encoding::Utf8Bom => 3,
            Encoding::Utf16Le | Encoding::Utf16Be => 2,
            _ => 0,
        }
    }
}

pub fn detect_encoding(head: &[u8]) -> Encoding {
    if head.len() >= 3 && head[0] == 0xEF && head[1] == 0xBB && head[2] == 0xBF {
        return Encoding::Utf8Bom;
    }
    if head.len() >= 2 && head[0] == 0xFF && head[1] == 0xFE {
        return Encoding::Utf16Le;
    }
    if head.len() >= 2 && head[0] == 0xFE && head[1] == 0xFF {
        return Encoding::Utf16Be;
    }
    // Rough check: if there are many invalid UTF-8 bytes, treat as latin-1.
    if std::str::from_utf8(head).is_err() {
        let sample = &head[..head.len().min(8192)];
        let invalid = sample.iter().filter(|&&b| b >= 0x80 && !(0xC0..=0xFD).contains(&b)).count();
        if invalid > sample.len() / 100 {
            return Encoding::Latin1;
        }
    }
    Encoding::Utf8
}

pub fn detect_line_ending(head: &[u8]) -> &'static str {
    let mut lf = 0usize;
    let mut crlf = 0usize;
    let mut prev_cr = false;
    for &b in head.iter().take(65536) {
        if b == b'\n' {
            if prev_cr {
                crlf += 1;
            } else {
                lf += 1;
            }
            prev_cr = false;
        } else {
            prev_cr = b == b'\r';
        }
    }
    if crlf == 0 && lf == 0 {
        "lf"
    } else if crlf > 0 && lf == 0 {
        "crlf"
    } else if lf > 0 && crlf == 0 {
        "lf"
    } else {
        "mixed"
    }
}

pub fn decode_line<'a>(bytes: &'a [u8], encoding: Encoding) -> Cow<'a, str> {
    let trimmed = trim_cr(bytes);
    match encoding {
        Encoding::Utf8 | Encoding::Utf8Bom => String::from_utf8_lossy(trimmed),
        Encoding::Utf16Le => {
            let (s, _, _) = encoding_rs::UTF_16LE.decode(trimmed);
            Cow::Owned(s.into_owned())
        }
        Encoding::Utf16Be => {
            let (s, _, _) = encoding_rs::UTF_16BE.decode(trimmed);
            Cow::Owned(s.into_owned())
        }
        Encoding::Latin1 => {
            let (s, _, _) = encoding_rs::WINDOWS_1252.decode(trimmed);
            Cow::Owned(s.into_owned())
        }
    }
}

fn trim_cr(bytes: &[u8]) -> &[u8] {
    if bytes.last() == Some(&b'\r') {
        &bytes[..bytes.len() - 1]
    } else {
        bytes
    }
}
