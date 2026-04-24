import { create } from "zustand";

interface SettingsState {
  theme: "dark" | "light";
  wrap: boolean;
  showDetailPanel: boolean;
  severityEnabled: Record<string, boolean>;
  toggleTheme: () => void;
  setWrap: (w: boolean) => void;
  toggleDetailPanel: () => void;
  toggleSeverity: (level: string) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: "dark",
  wrap: false,
  showDetailPanel: true,
  severityEnabled: { ERROR: true, WARN: true, INFO: true, DEBUG: true, TRACE: true },
  toggleTheme() {
    set((s) => {
      const next = s.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      return { theme: next };
    });
  },
  setWrap(w) {
    set({ wrap: w });
  },
  toggleDetailPanel() {
    set((s) => ({ showDetailPanel: !s.showDetailPanel }));
  },
  toggleSeverity(level) {
    set((s) => ({
      severityEnabled: { ...s.severityEnabled, [level]: !s.severityEnabled[level] },
    }));
  },
}));
