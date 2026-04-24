import type { ReactNode } from "react";
import {
  FolderOpenIcon,
  FileIcon,
  SearchIcon,
  FilterIcon,
  LayersIcon,
  WrapIcon,
  SunIcon,
  MoonIcon,
} from "../lib/icons";
import { useFolderStore } from "../state/folderStore";
import { useFilesStore } from "../state/filesStore";
import { useSettingsStore } from "../state/settingsStore";
import { pickFolder, pickLogFile } from "../lib/dialog";
import styles from "./Toolbar.module.css";

interface ToolbarButtonProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

function ToolbarButton({ icon, label, active, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.button} ${active ? styles.active : ""}`}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

export function Toolbar() {
  const openFolder = useFolderStore((s) => s.openFolder);
  const openPath = useFilesStore((s) => s.openPath);
  const theme = useSettingsStore((s) => s.theme);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const wrap = useSettingsStore((s) => s.wrap);
  const setWrap = useSettingsStore((s) => s.setWrap);
  const showDetail = useSettingsStore((s) => s.showDetailPanel);
  const toggleDetail = useSettingsStore((s) => s.toggleDetailPanel);

  const handleOpenFolder = async () => {
    const path = await pickFolder();
    if (path) await openFolder(path);
  };
  const handleOpenFile = async () => {
    const path = await pickLogFile();
    if (path) await openPath(path);
  };

  return (
    <div className={styles.toolbar}>
      <div className={styles.brand}>Log Reader</div>
      <div className={styles.sep} />
      <ToolbarButton
        icon={<FolderOpenIcon />}
        label="Open Folder (Ctrl+K Ctrl+O)"
        onClick={handleOpenFolder}
      />
      <ToolbarButton
        icon={<FileIcon />}
        label="Open File (Ctrl+O)"
        onClick={handleOpenFile}
      />
      <div className={styles.sep} />
      <ToolbarButton
        icon={<SearchIcon />}
        label="Toggle Details"
        active={showDetail}
        onClick={toggleDetail}
      />
      <ToolbarButton icon={<FilterIcon />} label="Filter" active={showDetail} onClick={toggleDetail} />
      <ToolbarButton icon={<LayersIcon />} label="Severity" active={showDetail} onClick={toggleDetail} />
      <div className={styles.spacer} />
      <ToolbarButton
        icon={<WrapIcon />}
        label={wrap ? "Wrap: On" : "Wrap: Off"}
        active={wrap}
        onClick={() => setWrap(!wrap)}
      />
      <ToolbarButton
        icon={theme === "dark" ? <MoonIcon /> : <SunIcon />}
        label={`Theme: ${theme}`}
        onClick={toggleTheme}
      />
    </div>
  );
}
