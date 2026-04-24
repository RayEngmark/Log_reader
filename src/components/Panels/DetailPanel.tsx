import { SearchBar } from "./SearchBar";
import { FilterPanel } from "./FilterPanel";
import { SeverityLegend } from "./SeverityLegend";
import styles from "./DetailPanel.module.css";

export function DetailPanel() {
  return (
    <aside className={styles.panel}>
      <Section title="Search">
        <SearchBar />
      </Section>
      <Section title="Filters">
        <FilterPanel />
      </Section>
      <Section title="Severity">
        <SeverityLegend />
      </Section>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHeader}>{title}</header>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}
