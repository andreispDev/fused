import type { CSSProperties, ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { APP_H, APP_W, FilmApp } from "../../app/FilmApp";
import { FONT, type Theme } from "../brand";
import { cameraAt, type Move, type Pose } from "../motion";
import { useProduct, type Product, type Rects } from "../useProduct";
import { LogoMark } from "./LogoMark";

export const BAR_H = 52;
export const WIN_W = APP_W;
export const WIN_H = APP_H + BAR_H;
export const CENTER = { px: WIN_W / 2, py: WIN_H / 2 };

type Props = {
  theme: Theme;
  product: Product;
  start: Pose;
  moves: Move[];
  opacity?: number;
  /** Drawn over the app in window coordinates; gets the measured targets. */
  children?: (rects: Rects) => ReactNode;
};

function windowStyle(c: Pose, blur: number): CSSProperties {
  const isFlat = Math.abs(c.rx) + Math.abs(c.ry) < 0.01;
  return {
    position: "absolute", left: c.cx - c.px, top: c.cy - c.py, width: WIN_W, height: WIN_H,
    transformOrigin: `${c.px}px ${c.py}px`,
    transform: `${isFlat ? "" : `perspective(2600px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) `}scale(${c.s})`,
    filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
  };
}

/** A touch of lens blur, only while the camera is moving fast. */
function speedBlur(a: Pose, b: Pose) {
  const move = Math.hypot((b.px - a.px) * b.s, (b.py - a.py) * b.s, b.cx - a.cx, b.cy - a.cy) + Math.abs(Math.log(b.s / a.s)) * 700;
  return Math.min(1.8, Math.max(0, (move - 26) * 0.035));
}

/** The real app (its web version) in a browser frame, filmed by a spring-smooth camera. */
export function BrowserWindow({ theme, product, start, moves, opacity = 1, children }: Props) {
  const frame = useCurrentFrame();
  const rects = useProduct(product);
  const pose = cameraAt(frame, start, moves);
  const blur = speedBlur(cameraAt(frame - 1, start, moves), pose);
  const isDark = theme === "dark";
  const edge = isDark ? "rgba(255,255,255,.14)" : "rgba(0,0,0,.10)";
  return (
    <div data-film-camera className="launch-window" style={{ ...windowStyle(pose, blur), opacity }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 14, boxShadow: `0 0 0 1px ${edge}, 0 60px 120px -30px rgba(0,0,0,${isDark ? 0.8 : 0.38})` }} />
      <AddressBar isDark={isDark} />
      <FilmApp theme={theme} style={{ borderRadius: "0 0 14px 14px" }} />
      <div style={{ position: "absolute", left: 0, top: BAR_H, width: APP_W, height: APP_H }}>{children?.(rects)}</div>
    </div>
  );
}

function AddressBar({ isDark }: { isDark: boolean }) {
  const dot = isDark ? "#4a4a4a" : "#cfcfcf";
  return (
    <div style={{ height: BAR_H, borderRadius: "14px 14px 0 0", background: isDark ? "#262626" : "#e6e6e6", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", fontFamily: FONT, boxSizing: "border-box", borderBottom: `1px solid ${isDark ? "#383838" : "#d8d8d8"}` }}>
      <div style={{ position: "absolute", left: 20, display: "flex", gap: 8 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 9, background: dot }} />)}
      </div>
      <div style={{ width: 460, height: 32, borderRadius: 9, background: isDark ? "#1c1c1c" : "#ffffff", color: isDark ? "#b8b8b8" : "#4f4f4f", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}>
        <LogoMark size={17} /> localhost:5173
      </div>
    </div>
  );
}
