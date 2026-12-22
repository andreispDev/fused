import { useCurrentFrame } from "remotion";
import type { Rect } from "../../film/driver";
import { inOut, rise } from "../motion";

type Props = { rect: Rect | undefined; from: number; to: number; pad?: number; maxW?: number; radius?: number; theme?: "light" | "dark" };

/** Outlines a measured part of the app. Drawn in window coordinates, so it always fits. */
export function Ring({ rect, from, to, pad = 6, maxW = Infinity, radius = 14, theme = "light" }: Props) {
  const frame = useCurrentFrame();
  if (!rect || frame < from || frame > to) return null;
  const seen = inOut(frame, from, to, 12);
  const grow = (1 - rise(frame, from, 16)) * 10 + pad;
  const ink = theme === "light" ? "17,17,17" : "255,255,255";
  return (
    <div
      style={{
        position: "absolute", left: rect.x - grow, top: rect.y - grow, width: Math.min(rect.w, maxW) + grow * 2, height: rect.h + grow * 2,
        borderRadius: radius, opacity: seen, boxShadow: `0 0 0 2px rgba(${ink},.9), 0 18px 40px -12px rgba(0,0,0,.35)`,
      }}
    />
  );
}
