import { open } from "@tauri-apps/plugin-dialog";

export async function pickFolder(): Promise<string | null> {
  try {
    const result = await open({ directory: true, multiple: false });
    if (typeof result === "string") return result;
    return null;
  } catch {
    return null;
  }
}

export async function pickLogFile(): Promise<string | null> {
  try {
    const result = await open({
      directory: false,
      multiple: false,
      filters: [
        { name: "Log Files", extensions: ["log", "txt", "out", "err", "trace"] },
        { name: "All Files", extensions: ["*"] },
      ],
    });
    if (typeof result === "string") return result;
    return null;
  } catch {
    return null;
  }
}
