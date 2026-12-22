import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLOR } from "../brand";
import { LogoMark, TOP_NODE } from "../components/LogoMark";
import { RisingText } from "../components/RisingText";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { glide, mix, rise } from "../motion";

export const INTRO_FRAMES = 120;
const LOGO = 230;
const LOGO_TOP = 380;
const LOGO_LEFT = { alone: 960 - LOGO / 2, withName: 536 };
const EXIT = 99;

/** 0–4 s: two tracks draw and fuse into the mark, the name rises, the top node opens the next scene. */
export function IntroScene({ name, tagline }: { name: string; tagline: string }) {
  const frame = useCurrentFrame();
  const slide = glide(frame, 22, 22);
  const left = mix(LOGO_LEFT.alone, LOGO_LEFT.withName, slide);
  const push = 1 + 0.035 * interpolate(frame, [0, INTRO_FRAMES], [0, 1]);
  const open = glide(frame, EXIT, INTRO_FRAMES - EXIT);
  const node = { x: left + LOGO * TOP_NODE.x, y: LOGO_TOP + LOGO * TOP_NODE.y };
  return (
    <Stage dark={1}>
      <AbsoluteFill style={{ scale: String(push), transformOrigin: `${node.x}px ${node.y}px` }}>
        <div style={{ position: "absolute", left, top: LOGO_TOP, scale: String(mix(1.25, 1, slide)) }}>
          <LogoMark
            size={LOGO}
            draw={glide(frame, 1, 21)}
            nodes={[rise(frame, 0, 12, true), rise(frame, 3, 12, true), rise(frame, 19, 16, true)]}
            tile={rise(frame, 18, 18)}
          />
        </div>
        <RisingText text={name} by="letter" at={39} style={{ position: "absolute", left: 820, top: 366, fontSize: 216, lineHeight: 1.15, fontWeight: 650, letterSpacing: "-0.05em", color: COLOR.onDark }} />
        <RisingText text={tagline} step={1} at={48} style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontSize: 50, fontWeight: 450, letterSpacing: "-0.02em", color: COLOR.mutedOnDark }} />
      </AbsoluteFill>
      {frame >= EXIT && (
        <div style={{ position: "absolute", left: node.x, top: node.y, width: 2, height: 2, borderRadius: 9, margin: -1, background: COLOR.light, scale: String(mix(LOGO * TOP_NODE.r, 1750, open ** 1.6)) }} />
      )}
      <Sfx sound="swell" at={0} volume={0.22} />
      <Sfx sound="thump" at={19} volume={0.4} />
      <Sfx sound="chime" at={20} volume={0.4} frames={80} />
      <Sfx sound="whoosh" at={EXIT + 5} volume={0.4} />
    </Stage>
  );
}
