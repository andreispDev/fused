import { interpolate } from "remotion";
import type { ClipData } from "../lib/clip";
import { ease } from "../theme";

/** A macOS-style arrow that follows the real recorded mouse path; it dips on each real click. */
export function Cursor({ data, at, scale }: { data: ClipData; at: number; scale: number }) {
  const moves = data.events.filter((e) => e.kind === "move");
  if (moves.length === 0 || at < moves[0].t - 0.4) return null;
  const pos = positionAt(moves, at);
  const click = data.events.filter((e) => e.kind === "click").find((e) => at >= e.t && at < e.t + 0.22);
  const press = click ? interpolate(at - click.t, [0, 0.07, 0.22], [1, 0.88, 1], { easing: ease.move }) : 1;
  const size = 54 / scale; // stays 54 px on screen at any zoom
  const opacity = presence(data, at);
  if (opacity <= 0) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{
        position: "absolute",
        left: pos.x - size * 0.22,
        top: pos.y - size * 0.12,
        scale: String(press),
        opacity,
        transformOrigin: "22% 12%",
        filter: "drop-shadow(0 2px 3px rgba(0,0,0,.35))",
        pointerEvents: "none",
      }}
    >
      <path d="M5.5 2.5 L5.5 19 L9.6 15.2 L12.4 21.4 L15.1 20.2 L12.4 14.2 L18 14.2 Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

type Move = ClipData["events"][number];

/** A resting hand leaves the screen: the arrow fades after 2 s still and returns before the next move. */
function presence(data: ClipData, at: number) {
  const acts = data.events.filter((e) => e.kind === "move" || e.kind === "click");
  const last = acts.filter((e) => e.t <= at).at(-1);
  const next = acts.find((e) => e.t > at);
  const idle = last ? at - (last.t + (last.ms ?? 0) / 1000) : Infinity;
  const fadeOut = interpolate(idle, [2, 2.4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fadeIn = next ? interpolate(next.t - at, [0, 0.3], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return Math.max(fadeOut, fadeIn);
}

function positionAt(moves: Move[], at: number) {
  let current = moves[0];
  for (const m of moves) if (m.t <= at) current = m;
  const from = current.t > at ? current.from! : current.from!;
  const dur = (current.ms ?? 450) / 1000;
  if (at < current.t) return { x: from.x, y: from.y };
  const p = Math.min(1, (at - current.t) / dur);
  const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  return { x: from.x + (current.x! - from.x) * e, y: from.y + (current.y! - from.y) * e };
}
