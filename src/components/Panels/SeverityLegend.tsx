import { useSettingsStore } from "../../state/settingsStore";
import styles from "./SeverityLegend.module.css";

const LEVELS: Array<{ name: string; color: string }> = [
  { name: "ERROR", color: "var(--sev-error)" },
  { name: "WARN", color: "var(--sev-warn)" },
  { name: "INFO", color: "var(--sev-info)" },
  { name: "DEBUG", color: "var(--sev-debug)" },
  { name: "TRACE", color: "var(--sev-trace)" },
];

export function SeverityLegend() {
  const enabled = useSettingsStore((s) => s.severityEnabled);
  const toggle = useSettingsStore((s) => s.toggleSeverity);
  return (
    <div className={styles.list}>
      {LEVELS.map((lvl) => (
        <label key={lvl.name} className={styles.row}>
          <input
            type="checkbox"
            checked={enabled[lvl.name] ?? true}
            onChange={() => toggle(lvl.name)}
            className={styles.checkbox}
          />
          <span className={styles.bar} style={{ background: lvl.color }} />
          <span className={styles.name}>{lvl.name}</span>
        </label>
      ))}
    </div>
  );
}
