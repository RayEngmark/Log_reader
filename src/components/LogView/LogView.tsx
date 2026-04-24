import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { FolderOpenIcon, FileIcon } from "../../lib/icons";
import { ipc } from "../../ipc/client";
import type { Line } from "../../ipc/contracts";
import { useActiveFile, useFilesStore } from "../../state/filesStore";
import { useFilterStore } from "../../state/filterStore";
import { useSearchStore } from "../../state/searchStore";
import { useSettingsStore } from "../../state/settingsStore";
import { pickFolder, pickLogFile } from "../../lib/dialog";
import { useFolderStore } from "../../state/folderStore";
import { LineRow } from "./LineRow";
import styles from "./LogView.module.css";

const ROW_HEIGHT = 18;
const FETCH_BUFFER = 100;

export function LogView() {
  const file = useActiveFile();
  if (!file) return <EmptyState />;
  return <FileLogView key={file.id} fileId={file.id} />;
}

function FileLogView({ fileId }: { fileId: number }) {
  const file = useFilesStore((s) => s.openFiles.find((f) => f.id === fileId));
  const filter = useFilterStore((s) => s.byFile[fileId]);
  const isFiltered = filter?.filterId != null && filter?.virtualLineCount != null;
  const totalLines = isFiltered ? (filter?.virtualLineCount ?? 0) : (file?.lineCount ?? 0);

  const wrap = useSettingsStore((s) => s.wrap);
  const severityEnabled = useSettingsStore((s) => s.severityEnabled);

  const search = useSearchStore((s) => s.byFile[fileId]);
  const activeMatch =
    search?.matches && search.matches.length > 0 ? search.matches[search.currentIndex] : null;

  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: totalLines,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 30,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const visibleStart = virtualItems[0]?.index ?? 0;
  const visibleEnd = virtualItems[virtualItems.length - 1]?.index ?? 0;

  // Line cache by virtual index.
  const [lineCache, setLineCache] = useState<Map<number, Line>>(() => new Map());
  const fetchTokenRef = useRef(0);

  useEffect(() => {
    if (totalLines === 0) {
      setLineCache(new Map());
      return;
    }
    const fetchStart = Math.max(0, visibleStart - FETCH_BUFFER);
    const fetchEnd = Math.min(totalLines, visibleEnd + 1 + FETCH_BUFFER);
    const count = fetchEnd - fetchStart;
    if (count <= 0) return;
    const token = ++fetchTokenRef.current;

    const promise = isFiltered
      ? ipc.readFilteredLines(fileId, filter!.filterId!, fetchStart, count)
      : ipc.readLines(fileId, fetchStart, count);

    promise
      .then((data) => {
        if (token !== fetchTokenRef.current) return;
        const m = new Map<number, Line>();
        data.forEach((l, i) => m.set(fetchStart + i, l));
        setLineCache(m);
      })
      .catch((err) => {
        console.error("read_lines failed", err);
      });
  }, [fileId, totalLines, visibleStart, visibleEnd, isFiltered, filter?.filterId]);

  // Scroll to active search match when it changes (unfiltered only for v1).
  useEffect(() => {
    if (!activeMatch || isFiltered) return;
    rowVirtualizer.scrollToIndex(activeMatch.lineIndex, { align: "center" });
  }, [activeMatch, isFiltered]); // eslint-disable-line react-hooks/exhaustive-deps

  // Gutter width grows with line count.
  const gutterDigits = Math.max(4, String(Math.max(1, totalLines)).length);
  const gutterWidth = gutterDigits * 8 + 20;

  const searchPattern = search?.pattern ?? "";
  const searchFlags = search?.flags;
  const searchRegex = useMemo(() => {
    if (!searchPattern || !searchFlags) return null;
    try {
      return new RegExp(searchPattern, searchFlags.caseInsensitive ? "gi" : "g");
    } catch {
      return null;
    }
  }, [searchPattern, searchFlags?.caseInsensitive]);

  if (totalLines === 0) {
    return (
      <div className={styles.logview}>
        <div className={styles.empty}>
          <h3 className={styles.title}>Empty file</h3>
          <p className={styles.text}>This file has no lines.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.logview}>
      <div
        ref={parentRef}
        className={styles.viewport}
        style={{ ["--gutter-w" as string]: `${gutterWidth}px` }}
      >
        <div
          className={styles.rowContainer}
          style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
        >
          {virtualItems.map((v) => {
            const line = lineCache.get(v.index);
            return (
              <LineRow
                key={v.key}
                virtualIndex={v.index}
                line={line}
                top={v.start}
                gutterWidth={gutterWidth}
                wrap={wrap}
                severityEnabled={severityEnabled}
                searchRegex={searchRegex}
                isActiveLine={
                  !!line && !!activeMatch && line.index === activeMatch.lineIndex
                }
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  const openFolder = useFolderStore((s) => s.openFolder);
  const openPath = useFilesStore((s) => s.openPath);

  const handleFolder = async () => {
    const p = await pickFolder();
    if (p) await openFolder(p);
  };
  const handleFile = async () => {
    const p = await pickLogFile();
    if (p) await openPath(p);
  };

  return (
    <div className={styles.logview}>
      <div className={styles.empty}>
        <h2 className={styles.title}>Log Reader</h2>
        <p className={styles.text}>
          Open a folder to browse log files, or open a single file.
        </p>
        <div className={styles.buttons}>
          <button type="button" className={styles.actionBtn} onClick={handleFolder}>
            <FolderOpenIcon /> Open Folder…
          </button>
          <button type="button" className={styles.actionBtnSecondary} onClick={handleFile}>
            <FileIcon /> Open File…
          </button>
        </div>
        <div className={styles.shortcuts}>
          <div>
            <kbd>Ctrl</kbd>+<kbd>F</kbd>
            <span>Search</span>
          </div>
          <div>
            <kbd>F3</kbd>
            <span>Next Match</span>
          </div>
          <div>
            <kbd>Ctrl</kbd>+<kbd>G</kbd>
            <span>Go to Line</span>
          </div>
          <div>
            <kbd>Ctrl</kbd>+<kbd>W</kbd>
            <span>Close Tab</span>
          </div>
        </div>
      </div>
    </div>
  );
}
