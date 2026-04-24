use crate::types::Severity;
use once_cell::sync::Lazy;
use regex::Regex;

struct SeverityRule {
    level: Severity,
    re: Regex,
}

static DEFAULT_RULES: Lazy<Vec<SeverityRule>> = Lazy::new(|| {
    vec![
        SeverityRule {
            level: Severity::Error,
            re: Regex::new(r"(?i)\b(?:error|err|fatal|severe|crit(?:ical)?|panic|exception)\b")
                .unwrap(),
        },
        SeverityRule {
            level: Severity::Warn,
            re: Regex::new(r"(?i)\b(?:warn(?:ing)?|wrn)\b").unwrap(),
        },
        SeverityRule {
            level: Severity::Info,
            re: Regex::new(r"(?i)\b(?:info|notice|note)\b").unwrap(),
        },
        SeverityRule {
            level: Severity::Debug,
            re: Regex::new(r"(?i)\b(?:debug|dbg|fine)\b").unwrap(),
        },
        SeverityRule {
            level: Severity::Trace,
            re: Regex::new(r"(?i)\b(?:trace|verbose|finest)\b").unwrap(),
        },
    ]
});

pub fn classify(line: &str) -> Option<Severity> {
    // Only check the first 200 characters — severity tokens typically appear early.
    let end = line.char_indices().nth(200).map(|(i, _)| i).unwrap_or(line.len());
    let head = &line[..end];
    for rule in DEFAULT_RULES.iter() {
        if rule.re.is_match(head) {
            return Some(rule.level);
        }
    }
    None
}
