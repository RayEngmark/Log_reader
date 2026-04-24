import { memo } from "react";
import type { Line, Severity } from "../../ipc/contracts";
import styles from "./LogView.module.css";

interface LineRowProps {
  virtualIndex: number;
  line: Line | undefined;
  top: number;
  gutterWidth: number;
  wrap: boolean;
  severityEnabled: Record<string, boolean>;
  searchRegex: RegExp | null;
  isActiveLine: boolean;
}

function severityVar(sev: Severity | null | undefined, enabled: Record<string, boolean>) {
  if (!sev) return "transparent";
  if (!enabled[sev]) return "transparent";
  switch (sev) {
    case "ERROR":
      return "var(--sev-error)";
    case "WARN":
      return "var(--sev-warn)";
    case "INFO":
      return "var(--sev-info)";
    case "DEBUG":
      return "var(--sev-debug)";
    case "TRACE":
      return "var(--sev-trace)";
  }
}

function renderContent(
  text: string,
  regex: RegExp | null,
  isActiveLine: boolean,
): React.ReactNode {
  if (!regex) return text;
  // Reset regex lastIndex because /g regex is stateful across calls.
  regex.lastIndex = 0;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null = regex.exec(text);
  let i = 0;
  while (m && i < 500) {
    const [matchText] = m;
    if (matchText.length === 0) {
      regex.lastIndex += 1;
      m = regex.exec(text);
      continue;
    }
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <mark
        key={`m${i}`}
        className={isActiveLine ? styles.matchActive : styles.match}
      >
        {matchText}
      </mark>,
    );
    last = m.index + matchText.length;
    m = regex.exec(text);
    i += 1;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const LineRow = memo(function LineRow({
  virtualIndex,
  line,
  top,
  gutterWidth,
  wrap,
  severityEnabled,
  searchRegex,
  isActiveLine,
}: LineRowProps) {
  const lineNum = line ? line.index + 1 : virtualIndex + 1;
  const sevColor = severityVar(line?.severity, severityEnabled);
  const text = line?.text ?? "";

  return (
    <div
      className={`${styles.row} ${isActiveLine ? styles.rowActive : ""}`}
      style={{ top: `${top}px` }}
      data-line={lineNum}
    >
      <div className={styles.gutter} style={{ width: gutterWidth }}>
        {lineNum}
      </div>
      <div className={styles.sevBar} style={{ background: sevColor }} />
      <div className={`${styles.content} ${wrap ? styles.wrap : ""}`}>
        {line ? renderContent(text, searchRegex, isActiveLine) : <span className={styles.loading}> </span>}
      </div>
    </div>
  );
});
