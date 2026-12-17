import { Easing } from "remotion";

/** Colours and type, taken from the app's own grayscale tokens. */
export const theme = {
  paper: "#f4f4f2",
  night: "#0f0f10",
  ink: "#111111",
  inkSoft: "#5f5f63",
  line: "#e3e3e0",
  white: "#ffffff",
  font: "Inter, system-ui, sans-serif",
};

/** Eases by role (HyperFrames motion rules): arrive on a long tail, move both ways, leave fast. */
export const ease = {
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
  move: Easing.bezier(0.65, 0, 0.35, 1),
  leave: Easing.bezier(0.7, 0, 0.84, 0),
};

/** The app is recorded at 1440×900 CSS px; on screen its window is 1560 px wide. */
export const APP = { width: 1440, height: 900, shown: 1560 };
export const FRAME = { width: 1920, height: 1080 };
