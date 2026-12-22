import { useCurrentFrame } from "remotion";
import { COLOR } from "../brand";
import { BrowserWindow, CENTER, WIN_H, WIN_W } from "../components/BrowserWindow";
import { Cursor } from "../components/Cursor";
import { Headline } from "../components/Headline";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { ANSWER, CHAT, interestDetail, QUESTION, streamed } from "../data";
import { glide, mix, rise, type Move, type Pose } from "../motion";
import type { ProductState } from "../useProduct";

export const ASSISTANT_FRAMES = 210;
/** The window shrinks into this tile; the closing scene starts from it. */
export const TILE = { size: 230, x: 960, y: 420 };

const TYPING = { at: 28, dur: 32 };
const SEND = 66;
const STREAM = { at: 74, dur: 80 };
const SCROLL = { at: 112, dur: 44, by: 150 };
const SHRINK = 184; // the window is flat and still by now

const START: Pose = { ...CENTER, s: 1, cx: 960, cy: 540, rx: 0, ry: -180 };
const MOVES: Move[] = [
  { at: -30, dur: 60, to: { ry: 0 } }, // second half of the flip
  { at: 2, dur: 30, to: { px: 693, py: 838, s: 2.1, cx: 960, cy: 600 } },
  { at: 62, dur: 34, to: { px: 693, py: 330, s: 1.24, cx: 1325, cy: 520, ry: -4, rx: 1.5 } },
  { at: 96, dur: 64, to: { s: 1.28, ry: -2 } },
  { at: 160, dur: 26, to: { ...CENTER, s: 0.8, cx: 960, cy: 540, ry: 0, rx: 0 } },
];

function stateAt(frame: number): ProductState {
  if (frame < SEND + 2) {
    const typed = Math.round(QUESTION.length * Math.min(1, Math.max(0, (frame - TYPING.at) / TYPING.dur)));
    return { draft: QUESTION.slice(0, typed) };
  }
  return { activeId: CHAT.interest, details: [interestDetail(streamed(ANSWER, progressAt(frame)))] };
}
const progressAt = (frame: number) => Math.min(1, Math.max(0, (frame - STREAM.at) / STREAM.dur));

/** Keeps the newest lines in view by moving the chat up a little at a time. */
function poseChat(frame: number) {
  return (win: HTMLElement) => {
    const box = win.querySelector<HTMLElement>("main section .overflow-y-auto");
    if (!box || frame < SEND + 2) return;
    // Like the app while it streams: the answer's buttons only come once the text is complete.
    const done = rise(frame, STREAM.at + STREAM.dur, 14);
    win.style.setProperty("--answer-tools", String(done));
    const messages = box.firstElementChild as HTMLElement | null;
    if (!messages) return;
    messages.style.position = "relative";
    messages.style.top = `${-SCROLL.by * glide(frame, SCROLL.at, SCROLL.dur)}px`;
  };
}

const TARGETS = {
  send: (win: HTMLElement) => win.querySelector('form button[type="submit"]'),
};
/** When each part of the answer starts to appear. */
const partAt = (heading: string) => STREAM.at + Math.round((ANSWER.indexOf(heading) / ANSWER.length) * STREAM.dur) + 3;
const PARTS = [partAt("## Quick"), partAt("## Step"), partAt("## Real")];

type Props = { headline: string; steps: readonly string[] };

/** 18–25 s: a question is typed and sent; the answer streams in, part by part. */
export function AssistantScene({ headline, steps }: Props) {
  const frame = useCurrentFrame();
  return (
    <Stage dark={glide(frame, -18, 36)}>
      {frame < SHRINK + 10 && (
        <BrowserWindow theme="dark" start={START} moves={MOVES} product={{ state: stateAt(frame), pose: poseChat(frame), targets: TARGETS }}>
          {(at) => <Cursor target={at.send} start={{ x: -260, y: 90 }} from={48} press={SEND} to={80} theme="dark" />}
        </BrowserWindow>
      )}
      <Headline headline={headline} from={74} to={170} edge={0.46} theme="dark">
        <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 14 }}>
          {steps.map((step, i) => <Part key={step} text={step} at={PARTS[i] ?? 0} out={159} />)}
        </div>
      </Headline>
      <ShrinkToTile />
      <Sfx sound="typing" at={TYPING.at} volume={0.32} frames={TYPING.dur} />
      <Sfx sound="click" at={SEND} volume={0.45} />
      <Sfx sound="whoosh" at={68} volume={0.3} />
      <Sfx sound="tick" at={PARTS[0]!} volume={0.25} />
      <Sfx sound="tick" at={PARTS[1]!} volume={0.25} />
      <Sfx sound="tick" at={PARTS[2]!} volume={0.25} />
      <Sfx sound="swell" at={172} volume={0.4} />
    </Stage>
  );
}

/** One part of the answer: lights up when that part starts to stream. */
function Part({ text, at, out }: { text: string; at: number; out: number }) {
  const frame = useCurrentFrame();
  const seen = rise(frame, 88, 20) * (1 - rise(frame, out, 12));
  const lit = rise(frame, at, 14);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: seen * mix(0.4, 1, lit), fontSize: 36, fontWeight: 500, letterSpacing: "-0.02em", color: COLOR.onDark }}>
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke={COLOR.onDark} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="17" cy="17" r="15" strokeWidth="2" strokeOpacity="0.45" />
        <circle cx="17" cy="17" r={16 * lit} fill={COLOR.onDark} stroke="none" />
        <path d="M10.5 17.5 L15 22 L23.5 12.5" stroke={COLOR.dark} strokeWidth="3" pathLength={1} strokeDasharray="1 1.2" strokeDashoffset={1 - lit} opacity={lit} />
      </svg>
      {text}
    </div>
  );
}

/** The window's outline closes in and becomes the logo's tile. */
function ShrinkToTile() {
  const frame = useCurrentFrame();
  if (frame < SHRINK) return null;
  const p = glide(frame, SHRINK + 7, 18);
  const w = mix(WIN_W * 0.8, TILE.size, p);
  const h = mix(WIN_H * 0.8, TILE.size, p);
  return (
    <div
      style={{
        position: "absolute", left: mix(960, TILE.x, p) - w / 2, top: mix(540, TILE.y, p) - h / 2, width: w, height: h,
        borderRadius: mix(14, (TILE.size * 14) / 64, p), background: COLOR.tile, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.2)",
        opacity: rise(frame, SHRINK, 8),
      }}
    />
  );
}
