import { PlusIcon, CloseIcon } from "../../lib/icons";
import { useActiveFile } from "../../state/filesStore";
import { useFilterStore } from "../../state/filterStore";
import { formatMs, formatLines } from "../../lib/format";
import type { FilterRule } from "../../ipc/contracts";
import styles from "./FilterPanel.module.css";

export function FilterPanel() {
  const file = useActiveFile();
  const fileId = file?.id;
  const per = useFilterStore((s) => (fileId != null ? s.byFile[fileId] : undefined));
  const addRule = useFilterStore((s) => s.addRule);
  const updateRule = useFilterStore((s) => s.updateRule);
  const removeRule = useFilterStore((s) => s.removeRule);
  const apply = useFilterStore((s) => s.apply);
  const clear = useFilterStore((s) => s.clear);

  const rules = per?.rules ?? [];
  const applying = per?.applying ?? false;
  const virtualCount = per?.virtualLineCount;
  const elapsed = per?.lastElapsedMs ?? 0;
  const error = per?.error;

  const disabled = fileId == null;

  return (
    <div className={styles.wrap}>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.addBtn}
          disabled={disabled}
          onClick={() => fileId != null && addRule(fileId, "include")}
          title="Add include rule"
        >
          <PlusIcon /> Include
        </button>
        <button
          type="button"
          className={styles.addBtn}
          disabled={disabled}
          onClick={() => fileId != null && addRule(fileId, "exclude")}
          title="Add exclude rule"
        >
          <PlusIcon /> Exclude
        </button>
        <div className={styles.spacer} />
        <button
          type="button"
          className={styles.applyBtn}
          disabled={disabled || applying || rules.length === 0}
          onClick={() => fileId != null && apply(fileId)}
        >
          {applying ? "Applying…" : "Apply"}
        </button>
        {virtualCount != null && (
          <button
            type="button"
            className={styles.clearBtn}
            disabled={disabled}
            onClick={() => fileId != null && clear(fileId)}
            title="Clear filter"
          >
            Clear
          </button>
        )}
      </div>

      {rules.length === 0 ? (
        <p className={styles.empty}>No filter rules.</p>
      ) : (
        <div className={styles.rules}>
          {rules.map((rule) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              onChange={(patch) => fileId != null && updateRule(fileId, rule.id, patch)}
              onRemove={() => fileId != null && removeRule(fileId, rule.id)}
            />
          ))}
        </div>
      )}

      {error && <div className={styles.error}>{error}</div>}
      {!error && virtualCount != null && (
        <div className={styles.status}>
          {formatLines(virtualCount)} lines match · {formatMs(elapsed)}
        </div>
      )}
    </div>
  );
}

function RuleRow({
  rule,
  onChange,
  onRemove,
}: {
  rule: FilterRule;
  onChange: (patch: Partial<FilterRule>) => void;
  onRemove: () => void;
}) {
  return (
    <div className={styles.rule}>
      <input
        type="checkbox"
        checked={rule.enabled}
        onChange={(e) => onChange({ enabled: e.target.checked })}
        title={rule.enabled ? "Disable rule" : "Enable rule"}
      />
      <button
        type="button"
        className={styles.modeBadge}
        data-mode={rule.mode}
        onClick={() =>
          onChange({ mode: rule.mode === "include" ? "exclude" : "include" })
        }
        title="Toggle include/exclude"
      >
        {rule.mode === "include" ? "+" : "−"}
      </button>
      <input
        type="color"
        value={rule.color}
        onChange={(e) => onChange({ color: e.target.value })}
        className={styles.colorPicker}
        title="Highlight color"
      />
      <input
        type="text"
        className={styles.patternInput}
        placeholder="regex…"
        value={rule.pattern}
        onChange={(e) => onChange({ pattern: e.target.value })}
      />
      <label className={styles.caseToggle} title="Case insensitive">
        <input
          type="checkbox"
          checked={rule.caseInsensitive}
          onChange={(e) => onChange({ caseInsensitive: e.target.checked })}
        />
        <span>Aa</span>
      </label>
      <button
        type="button"
        className={styles.removeBtn}
        onClick={onRemove}
        aria-label="Remove rule"
        title="Remove rule"
      >
        <CloseIcon width={12} height={12} />
      </button>
    </div>
  );
}
