import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ease, theme } from "../theme";

type Props = { text: string; at: number; out: number; x: number; y: number; dark?: boolean };

/** A short phrase naming what the UI is doing, on a pill near it (frame px). */
export function Label({ text, at, out, x, y, dark = false }: Props) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inP = interpolate(t, [at, at + 0.22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.arrive });
  const outP = interpolate(t, [out, out + 0.14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.leave });
  if (inP === 0 || outP === 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        maxWidth: 420,
        padding: "16px 24px",
        borderRadius: 20,
        lineHeight: 1.22,
        background: dark ? "rgba(24,24,26,.92)" : "#ffffff",
        color: dark ? "#f5f5f5" : theme.ink,
        fontFamily: theme.font,
        fontSize: 30,
        fontWeight: 560,
        letterSpacing: "-0.01em",
        boxShadow: "0 10px 30px -8px rgba(0,0,0,.25), 0 0 0 1px rgba(0,0,0,.06)",
        opacity: inP * (1 - outP),
        filter: `blur(${(1 - inP) * 5 + outP * 6}px)`,
      }}
    >
      {text}
    </div>
  );
}
