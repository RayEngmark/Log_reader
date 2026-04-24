import type { MouseEvent } from "react";
import { FileIcon, CloseIcon } from "../../lib/icons";
import { useFilesStore } from "../../state/filesStore";
import styles from "./TabBar.module.css";

export function TabBar() {
  const files = useFilesStore((s) => s.openFiles);
  const activeId = useFilesStore((s) => s.activeFileId);
  const setActive = useFilesStore((s) => s.setActive);
  const closeFile = useFilesStore((s) => s.closeFile);

  if (files.length === 0) {
    return (
      <div className={styles.tabbar}>
        <div className={styles.empty}>No files open</div>
      </div>
    );
  }

  const handleClose = (e: MouseEvent, id: number) => {
    e.stopPropagation();
    void closeFile(id);
  };

  return (
    <div className={styles.tabbar}>
      {files.map((f) => (
        <div
          key={f.id}
          className={`${styles.tab} ${activeId === f.id ? styles.active : ""}`}
          onClick={() => setActive(f.id)}
          onAuxClick={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              void closeFile(f.id);
            }
          }}
          title={f.path}
          role="tab"
          aria-selected={activeId === f.id}
        >
          <FileIcon />
          <span className={styles.tabName}>{f.name}</span>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={(e) => handleClose(e, f.id)}
            aria-label={`Close ${f.name}`}
            tabIndex={-1}
          >
            <CloseIcon width={12} height={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
