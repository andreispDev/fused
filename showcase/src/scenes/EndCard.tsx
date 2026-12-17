import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Logo } from "../components/Logo";
import { Words } from "../components/Words";
import { ease, theme } from "../theme";

/** The claim, then the mark lands, the name wipes in beside it, and the command to start holds. */
export const END_SECONDS = 5.5;

export function EndCard() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const mark = interpolate(t, [1.6, 2.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.spring({ damping: 0.8 * 20 }) });
  const wipe = interpolate(t, [2.15, 2.75], [100, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.arrive });
  const cta = interpolate(t, [2.9, 3.3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.arrive });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: theme.font }}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Words text="Patient. Private. On your computer." at={0.1} out={1.35} size={84} strong="Private" />
      </AbsoluteFill>
      <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: -40 }}>
        <div style={{ opacity: Math.min(1, mark * 1.4), scale: String(0.72 + 0.28 * mark), filter: `blur(${(1 - Math.min(1, mark)) * 10}px)` }}>
          <Logo size={150} />
        </div>
        <div style={{ clipPath: `inset(0 ${wipe}% 0 0)`, fontSize: 96, fontWeight: 650, letterSpacing: "-0.035em", color: theme.ink }}>
          Train of Thoughts
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 680,
          display: "flex",
          alignItems: "center",
          gap: 18,
          opacity: cta,
          filter: `blur(${(1 - cta) * 6}px)`,
        }}
      >
        <div style={{ padding: "16px 28px", borderRadius: 14, background: "#111", color: "#f2f2f2", fontFamily: "Consolas, 'Cascadia Mono', monospace", fontSize: 32 }}>
          ollama pull qwen3:4b-instruct
        </div>
        <div style={{ fontSize: 30, color: theme.inkSoft, fontWeight: 500 }}>then open the app</div>
      </div>
    </AbsoluteFill>
  );
}
