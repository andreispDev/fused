import type React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { theme } from "../theme";

type Props = {
  text: string;
  /** Scene second the first word starts. */
  at: number;
  /** Scene second the words start leaving (blur out, word by word). */
  out?: number;
  size?: number;
  weight?: number;
  color?: string;
  /** One word drawn in full ink while the rest are softer (the line's meaning). */
  strong?: string;
  style?: React.CSSProperties;
};

/** A line that lands word by word (blur 6 → 0 px, 0.13 s, 0.067 s apart) and then stays dead still. */
export function Words({ text, at, out, size = 72, weight = 600, color = theme.ink, strong, style }: Props) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const words = text.split(" ");
  return (
    <div style={{ fontFamily: theme.font, fontSize: size, fontWeight: weight, letterSpacing: "-0.025em", lineHeight: 1.08, color, ...style }}>
      {words.map((word, i) => {
        const start = at + i * 0.067;
        const leave = out === undefined ? Infinity : out + i * 0.04;
        const inP = interpolate(t, [start, start + 0.13], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const outP = interpolate(t, [leave, leave + 0.16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const bare = (w: string) => w.replace(/[.,?!]/g, "");
        const isSoft = strong !== undefined && bare(word) !== bare(strong);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: "0.26em",
              opacity: (inP * (1 - outP)) * (isSoft ? 0.55 : 1),
              filter: `blur(${(1 - inP) * 6 + outP * 8}px)`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}
