import { useMemo } from "react";
import type { FolderNode } from "../../ipc/contracts";
import {
  ChevronRightIcon,
  ChevronDownIcon,
  FolderIcon,
  FolderOpenIcon,
  FileIcon,
} from "../../lib/icons";
import { useFolderStore } from "../../state/folderStore";
import { useFilesStore } from "../../state/filesStore";
import { formatBytes } from "../../lib/format";
import styles from "./FolderTree.module.css";

export function FolderTree({ root }: { root: FolderNode }) {
  return (
    <div className={styles.tree}>
      <TreeNode node={root} depth={0} isRoot />
    </div>
  );
}

function TreeNode({
  node,
  depth,
  isRoot,
}: {
  node: FolderNode;
  depth: number;
  isRoot?: boolean;
}) {
  const expanded = useFolderStore((s) => s.expanded.has(node.path));
  const children = useFolderStore((s) => s.childrenByPath[node.path]);
  const toggle = useFolderStore((s) => s.toggleExpanded);
  const openPath = useFilesStore((s) => s.openPath);
  const activeFileId = useFilesStore((s) => s.activeFileId);
  const openFiles = useFilesStore((s) => s.openFiles);
  const isOpen = openFiles.some((f) => f.path === node.path);
  const isActive = openFiles.find((f) => f.id === activeFileId)?.path === node.path;

  const handleClick = () => {
    if (node.isDir) {
      void toggle(node.path);
    } else {
      void openPath(node.path);
    }
  };

  const indentPx = useMemo(() => depth * 12 + 4, [depth]);

  return (
    <div>
      <div
        className={`${styles.row} ${isActive ? styles.active : ""}`}
        style={{ paddingLeft: indentPx }}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleClick();
          }
        }}
        role="button"
        tabIndex={0}
        title={node.path}
      >
        {node.isDir ? (
          <span className={styles.chevron}>
            {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </span>
        ) : (
          <span className={styles.chevronPlaceholder} />
        )}
        <span className={styles.icon}>
          {node.isDir ? (
            expanded ? (
              <FolderOpenIcon />
            ) : (
              <FolderIcon />
            )
          ) : (
            <FileIcon style={{ opacity: node.isLogFile ? 1 : 0.6 }} />
          )}
        </span>
        <span
          className={`${styles.name} ${isOpen ? styles.openFile : ""} ${
            !node.isDir && !node.isLogFile ? styles.dimmed : ""
          }`}
        >
          {isRoot ? node.name || node.path : node.name}
        </span>
        {!node.isDir && (
          <span className={styles.meta}>{formatBytes(node.sizeBytes)}</span>
        )}
      </div>
      {node.isDir && expanded && children && (
        <div>
          {children.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
