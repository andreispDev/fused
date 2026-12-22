import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import type { Theme } from "../brand";
import { rise } from "../motion";

type Props = { at: number; out: number; width: number; zoom?: number; theme?: Theme; tilt?: number; children: ReactNode };

/** A piece of the app's own UI lifted out of the window, floating in front of it. */
export function FloatingCard({ at, out, width, zoom = 1.4, theme = "light", tilt = 9, children }: Props) {
  const frame = useCurrentFrame();
  const p = rise(frame, at, 30);
  const leave = rise(frame, out, 14);
  const bob = Math.sin(frame / 26) * 3;
  return (
    <div style={{ opacity: Math.min(1, p * 1.4) * (1 - leave), transform: `perspective(1400px) translate3d(0, ${(1 - p) * 70 + bob - leave * 30}px, 0) rotateY(${tilt * (1.6 - 0.6 * p)}deg) rotateX(${(1 - p) * 14}deg)` }}>
      <div className="film-app" style={{ colorScheme: theme, width, zoom, padding: 20, borderRadius: 14, background: "var(--color-elevated)", boxShadow: "0 0 0 0.5px rgba(0,0,0,.12), 0 26px 50px -18px rgba(0,0,0,.38)" }}>
        {children}
      </div>
    </div>
  );
}
