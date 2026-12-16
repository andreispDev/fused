// Apply a pinned light/dark choice before the first paint (no flash).
// A separate file, not inline, so the desktop app's security policy can forbid inline scripts.
try {
  document.querySelector('meta[name="color-scheme"]').content =
    localStorage.getItem("color-scheme") ?? "light dark";
} catch {
  // No storage (private mode): keep following the system theme.
}
