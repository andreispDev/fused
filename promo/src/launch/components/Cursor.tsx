import { useCurrentFrame } from "remotion";
import type { Rect } from "../../film/driver";
import { glide, mix, rise } from "../motion";

type Props = {
  /** The measured control to press (window coordinates). */
  target: Rect | undefined;
  /** Where the pointer starts, relative to the target's center. */
  start: { x: number; y: number };
  from: number;
  press: number;
  to: number;
  theme?: "light" | "dark";
  size?: number;
};

/** A pointer that travels to a real control, presses it, and leaves. Lives inside the window. */
export function Cursor({ target, start, from, press, to, theme = "light", size = 26 }: Props) {
  const frame = useCurrentFrame();
  if (!target || frame < from || frame > to) return null;
  const go = glide(frame, from, press - from - 1);
  const x = target.x + target.w / 2 + mix(start.x, 0, go);
  const y = target.y + target.h / 2 + mix(start.y, 0, go);
  const seen = rise(frame, from, 8) * (1 - rise(frame, to - 8, 8));
  const down = Math.max(0, 1 - Math.abs(frame - press) / 3);
  const ring = rise(frame, press, 14);
  const ink = theme === "light" ? "17,17,17" : "255,255,255";
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: seen, pointerEvents: "none" }}>
      {frame >= press && (
        <div style={{ position: "absolute", left: -22, top: -22, width: 44, height: 44, borderRadius: 99, border: `2px solid rgba(${ink},${0.45 * (1 - ring)})`, scale: String(0.3 + ring) }} />
      )}
      <svg width={size} height={size * 1.25} viewBox="0 0 20 25" style={{ position: "absolute", left: -2, top: -1, scale: String(1 - 0.16 * down), transformOrigin: "2px 2px", filter: "drop-shadow(0 2px 4px rgba(0,0,0,.35))" }}>
        <path d="M2 1.5 V19 L6.6 14.9 L9.7 22.2 L13 20.8 L9.9 13.7 H16 Z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
