import { useActiveFile } from "../state/filesStore";
import { useFilterStore } from "../state/filterStore";
import { useSearchStore } from "../state/searchStore";
import { formatBytes, formatLines } from "../lib/format";
import styles from "./StatusBar.module.css";

export function StatusBar() {
  const file = useActiveFile();
  const fileId = file?.id;
  const filter = useFilterStore((s) => (fileId != null ? s.byFile[fileId] : undefined));
  const search = useSearchStore((s) => (fileId != null ? s.byFile[fileId] : undefined));

  if (!file) {
    return (
      <footer className={styles.bar}>
        <span className={styles.segment}>Ready</span>
      </footer>
    );
  }

  const filterActive = filter?.filterId != null && filter?.virtualLineCount != null;
  const searchActive = (search?.matches?.length ?? 0) > 0;

  return (
    <footer className={styles.bar}>
      <span className={styles.segment} title={file.path}>
        {file.path}
      </span>
      <span className={styles.spacer} />
      <span className={styles.segment}>{file.encoding.toUpperCase()}</span>
      <span className={styles.segment}>{file.lineEnding.toUpperCase()}</span>
      <span className={styles.segment}>{formatBytes(file.sizeBytes)}</span>
      <span className={styles.segment}>
        {formatLines(file.lineCount)} lines
        {filterActive ? ` · filter: ${formatLines(filter!.virtualLineCount!)} shown` : ""}
      </span>
      {searchActive && search && (
        <span className={styles.segment}>
          {(search.currentIndex + 1).toLocaleString()} / {search.matches.length.toLocaleString()}
        </span>
      )}
    </footer>
  );
}
