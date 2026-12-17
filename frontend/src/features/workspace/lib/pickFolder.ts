/** The desktop app's own folder dialog; null if the user closes it. Desktop only. */
export async function pickFolder(): Promise<string | null> {
  // Loaded on demand: the website never needs the desktop bridge.
  const { open } = await import("@tauri-apps/plugin-dialog");
  const picked = await open({ directory: true, multiple: false, title: "Choose a project folder" });
  return typeof picked === "string" ? picked : null;
}
