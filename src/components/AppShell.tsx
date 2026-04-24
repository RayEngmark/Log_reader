import { Toolbar } from "./Toolbar";
import { Sidebar } from "./Sidebar/Sidebar";
import { TabBar } from "./Tabs/TabBar";
import { LogView } from "./LogView/LogView";
import { DetailPanel } from "./Panels/DetailPanel";
import { StatusBar } from "./StatusBar";
import { EventBridge } from "../ipc/EventBridge";
import { useSettingsStore } from "../state/settingsStore";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import styles from "./AppShell.module.css";

export function AppShell() {
  useKeyboardShortcuts();
  const showDetail = useSettingsStore((s) => s.showDetailPanel);
  return (
    <div className="app-shell">
      <EventBridge />
      <Toolbar />
      <div className={styles.body}>
        <Sidebar />
        <div className={styles.divider} />
        <div className={styles.main}>
          <TabBar />
          <div className={styles.content}>
            <LogView />
            {showDetail && (
              <>
                <div className={styles.divider} />
                <DetailPanel />
              </>
            )}
          </div>
          <StatusBar />
        </div>
      </div>
    </div>
  );
}
