import { AbsoluteFill, useCurrentFrame } from "remotion";
import { COLOR } from "../brand";
import { LogoMark } from "../components/LogoMark";
import { RisingText } from "../components/RisingText";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { glide, mix, rise } from "../motion";
import { TILE } from "./PrivacyScene";

export const CLOSING_FRAMES = 160;

type Props = { name: string; tagline: string; cta: string; detail: string; note: string };

/** 54.5–60 s: the tile gets its mark, then the name, the tagline and the call to action. */
export function ClosingScene({ name, tagline, cta, detail, note }: Props) {
  const frame = useCurrentFrame();
  const lift = glide(frame, 14, 26);
  const button = rise(frame, 54, 26, true);
  const press = Math.max(0, 1 - Math.abs(frame - 92) / 5);
  const small = rise(frame, 66, 22);
  return (
    <Stage dark={1}>
      <AbsoluteFill style={{ scale: String(1 + 0.02 * (frame / CLOSING_FRAMES)) }}>
        <div style={{ position: "absolute", left: TILE.x - TILE.size / 2, top: TILE.y - TILE.size / 2 - 200 * lift, scale: String(mix(1, 0.8, lift)) }}>
          <LogoMark size={TILE.size} draw={glide(frame, 0, 20)} nodes={[rise(frame, 0, 12, true), rise(frame, 3, 12, true), rise(frame, 17, 16, true)]} />
        </div>
        <RisingText text={name} by="letter" at={24} style={{ position: "absolute", left: 0, right: 0, top: 336, textAlign: "center", fontSize: 200, lineHeight: 1.15, fontWeight: 650, letterSpacing: "-0.05em", color: COLOR.onDark }} />
        <RisingText text={tagline} at={36} style={{ position: "absolute", left: 0, right: 0, top: 590, textAlign: "center", fontSize: 52, fontWeight: 450, letterSpacing: "-0.02em", color: COLOR.mutedOnDark }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 730, display: "flex", justifyContent: "center" }}>
          <div style={{ background: COLOR.onDark, color: COLOR.ink, borderRadius: 20, padding: "26px 52px", fontSize: 42, fontWeight: 600, letterSpacing: "-0.02em", opacity: Math.min(1, button), scale: String((0.86 + 0.14 * button) * (1 - 0.04 * press)), boxShadow: "0 24px 70px -20px rgba(255,255,255,.28)" }}>
            {cta}
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 872, textAlign: "center", fontSize: 32, fontWeight: 450, letterSpacing: "-0.01em", color: COLOR.mutedOnDark, opacity: small }}>{detail}</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", right: 60, bottom: 46, fontSize: 22, color: "#7d7d7d", opacity: small }}>{note}</div>
      <Sfx sound="thump" at={17} volume={0.4} />
      <Sfx sound="chime" at={18} volume={0.45} frames={80} />
      <Sfx sound="pop" at={55} volume={0.3} />
    </Stage>
  );
}
