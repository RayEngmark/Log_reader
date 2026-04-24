import { useEffect } from "react";
import { CaseIcon, WordIcon, ArrowUpIcon, ArrowDownIcon, CloseIcon } from "../../lib/icons";
import { useActiveFile } from "../../state/filesStore";
import { useSearchStore } from "../../state/searchStore";
import { formatMs } from "../../lib/format";
import styles from "./SearchBar.module.css";

export function SearchBar() {
  const file = useActiveFile();
  const fileId = file?.id;
  const per = useSearchStore((s) => (fileId != null ? s.byFile[fileId] : undefined));
  const setPattern = useSearchStore((s) => s.setPattern);
  const setFlags = useSearchStore((s) => s.setFlags);
  const run = useSearchStore((s) => s.run);
  const cancel = useSearchStore((s) => s.cancel);
  const clear = useSearchStore((s) => s.clear);
  const goTo = useSearchStore((s) => s.goTo);

  const pattern = per?.pattern ?? "";
  const flags = per?.flags ?? { caseInsensitive: false, wholeWord: false, regex: true };
  const matches = per?.matches ?? [];
  const current = per?.currentIndex ?? 0;
  const status = per?.status ?? "idle";
  const elapsed = per?.elapsedMs ?? 0;
  const error = per?.error;

  // Debounced auto-run on pattern change.
  useEffect(() => {
    if (fileId == null) return;
    if (!pattern) {
      return;
    }
    const t = setTimeout(() => {
      void run(fileId);
    }, 250);
    return () => clearTimeout(t);
  }, [fileId, pattern, flags.caseInsensitive, flags.wholeWord]); // eslint-disable-line

  const handleNext = () => {
    if (fileId == null) return;
    goTo(fileId, 1);
  };
  const handlePrev = () => {
    if (fileId == null) return;
    goTo(fileId, -1);
  };
  const handleClear = () => {
    if (fileId == null) return;
    if (status === "searching") void cancel(fileId);
    clear(fileId);
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.inputRow}>
        <input
          type="text"
          placeholder="Search (regex)…"
          className={styles.input}
          value={pattern}
          disabled={fileId == null}
          onChange={(e) => fileId != null && setPattern(fileId, e.target.value)}
          onKeyDown={(e) => {
            if (fileId == null) return;
            if (e.key === "Enter") {
              if (e.shiftKey) handlePrev();
              else handleNext();
            } else if (e.key === "Escape") {
              handleClear();
            }
          }}
          aria-label="Search pattern"
        />
        {pattern && (
          <button
            type="button"
            className={styles.clearBtn}
            title="Clear"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <CloseIcon width={12} height={12} />
          </button>
        )}
      </div>
      <div className={styles.controls}>
        <div className={styles.flags}>
          <FlagButton
            label="Match Case"
            icon={<CaseIcon />}
            active={flags.caseInsensitive === false}
            onClick={() =>
              fileId != null && setFlags(fileId, { caseInsensitive: !flags.caseInsensitive })
            }
          />
          <FlagButton
            label="Whole Word"
            icon={<WordIcon />}
            active={flags.wholeWord}
            onClick={() => fileId != null && setFlags(fileId, { wholeWord: !flags.wholeWord })}
          />
        </div>
        <div className={styles.spacer} />
        <div className={styles.nav}>
          <button
            type="button"
            className={styles.navBtn}
            title="Previous (Shift+Enter)"
            onClick={handlePrev}
            disabled={matches.length === 0}
          >
            <ArrowUpIcon />
          </button>
          <button
            type="button"
            className={styles.navBtn}
            title="Next (Enter)"
            onClick={handleNext}
            disabled={matches.length === 0}
          >
            <ArrowDownIcon />
          </button>
        </div>
      </div>
      <div className={styles.count}>
        {error ? (
          <span className={styles.error}>{error}</span>
        ) : status === "searching" ? (
          <span>Searching… {matches.length.toLocaleString()} matches so far</span>
        ) : matches.length === 0 ? (
          <span>{pattern ? "No matches" : "Type a pattern to search"}</span>
        ) : (
          <span>
            {(current + 1).toLocaleString()} / {matches.length.toLocaleString()} match
            {matches.length === 1 ? "" : "es"}
            {status === "done" ? ` · ${formatMs(elapsed)}` : ""}
          </span>
        )}
      </div>
    </div>
  );
}

function FlagButton({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.flagBtn} ${active ? styles.active : ""}`}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}
