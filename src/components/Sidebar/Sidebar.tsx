import { FolderOpenIcon, CloseIcon } from "../../lib/icons";
import { useFolderStore } from "../../state/folderStore";
import { pickFolder } from "../../lib/dialog";
import { FolderTree } from "./FolderTree";
import styles from "./Sidebar.module.css";

export function Sidebar() {
  const root = useFolderStore((s) => s.root);
  const openFolder = useFolderStore((s) => s.openFolder);
  const closeFolder = useFolderStore((s) => s.closeFolder);

  const handleOpen = async () => {
    const path = await pickFolder();
    if (path) await openFolder(path);
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <span className={styles.title}>Explorer</span>
        {root && (
          <button
            type="button"
            className={styles.iconBtn}
            title="Close folder"
            onClick={closeFolder}
          >
            <CloseIcon />
          </button>
        )}
      </div>
      {root ? (
        <FolderTree root={root} />
      ) : (
        <div className={styles.section}>
          <div className={styles.empty}>
            <FolderOpenIcon width={24} height={24} />
            <p className={styles.emptyText}>No folder opened</p>
            <button type="button" className={styles.primaryButton} onClick={handleOpen}>
              Open Folder…
            </button>
            <p className={styles.hint}>Select a folder of .log or .txt files to browse.</p>
          </div>
        </div>
      )}
    </aside>
  );
}
