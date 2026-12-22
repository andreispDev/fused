import type { ReactNode } from "react";
import { AbsoluteFill, interpolateColors } from "remotion";
import { COLOR, FONT } from "../brand";

// overflow "clip", not "hidden": a dialog taking focus would scroll a hidden box and shift the shot.
/** The backdrop: a flat tone with one soft pool of light. `dark` 0 = light stage, 1 = dark;
 * `glow` 0 = only the flat tone (what the intro ends on). */
export function Stage({ dark, glow = 1, children }: { dark: number; glow?: number; children?: ReactNode }) {
  const base = interpolateColors(dark, [0, 1], [COLOR.light, COLOR.dark]);
  return (
    <AbsoluteFill style={{ backgroundColor: base, overflow: "clip", fontFamily: FONT }}>
      <AbsoluteFill style={{ background: `radial-gradient(70% 60% at 50% 0%, rgba(255,255,255,${0.9 * (1 - dark) * glow}), transparent)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(60% 55% at 50% 100%, rgba(255,255,255,${0.09 * dark}), transparent)` }} />
      {children}
    </AbsoluteFill>
  );
}
