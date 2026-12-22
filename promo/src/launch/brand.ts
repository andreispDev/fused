// Fused's own look, from frontend/src/styles/index.css: black, white and grays, Inter.
export const FPS = 30;
export const FONT = '"Inter Variable", sans-serif';

export const COLOR = {
  ink: "#111111",
  tile: "#161616",
  paper: "#ffffff",
  light: "#f1f1f1",
  dark: "#0b0b0b",
  muted: "#5c5c5c",
  mutedOnDark: "#a8a8a8",
  onDark: "#f4f4f4",
} as const;

export type Theme = "light" | "dark";
