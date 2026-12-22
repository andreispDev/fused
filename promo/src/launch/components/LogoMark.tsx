import { COLOR } from "../brand";

type Props = {
  size: number;
  /** How much of the two tracks is drawn, 0–1. */
  draw?: number;
  /** How far the three end nodes have popped in, 0–1 each. */
  nodes?: [top: number, middle: number, bottom: number];
  /** The rounded tile behind the mark. */
  tile?: number;
};

// Same artwork as frontend/public/favicon.svg.
const NODES = [
  { cx: 50, cy: 11 },
  { cx: 45, cy: 31 },
  { cx: 19, cy: 54 },
];
/** The mark inside its tile: 64-unit artwork, scaled 0.75 and moved by (6, 7.6). */
const inTile = (v: number, move: number) => (v * 0.75 + move) / 64;
export const TOP_NODE = { x: inTile(50, 6), y: inTile(11, 7.6), r: (6.5 * 0.75) / 64 };

/** Fused's mark: two tracks merging into one line, an F, with a node at each end. */
export function LogoMark({ size, draw = 1, nodes = [1, 1, 1], tile = 1 }: Props) {
  const track = { pathLength: 1, strokeDasharray: "1 1.2", strokeDashoffset: 1 - draw, opacity: draw > 0.001 ? 1 : 0 };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <rect width="64" height="64" rx="14" fill={COLOR.tile} opacity={tile} />
      <rect x="0.25" y="0.25" width="63.5" height="63.5" rx="13.75" fill="none" stroke="#fff" strokeOpacity={0.16 * tile} strokeWidth="0.5" />
      <g transform="translate(6 7.6) scale(0.75)" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M46 11 H36 C26 11 19 18 19 28 V50" {...track} />
        <path d="M41 31 H37 C28 31 21 36 19 47" {...track} />
        <g fill="#fff" stroke="none">
          {NODES.map((n, i) => (
            <circle key={n.cy} {...n} r={6.5 * nodes[i]!} />
          ))}
        </g>
      </g>
    </svg>
  );
}
