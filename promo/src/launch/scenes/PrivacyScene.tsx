import { useCurrentFrame } from "remotion";
import { ensureValue, findText, mainWindow } from "../../film/driver";
import { poseChatMoved } from "../appPose";
import { COLOR } from "../brand";
import { BrowserWindow, CENTER, WIN_H, WIN_W } from "../components/BrowserWindow";
import { Cursor } from "../components/Cursor";
import { Headline } from "../components/Headline";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { ANSWER, CHAT, interestDetail } from "../data";
import { glide, mix, rise, type Move } from "../motion";
import { ANSWER_MOVED } from "./AssistantScene";
import { WIDE } from "./DashboardScene";

export const PRIVACY_FRAMES = 200;
/** The window shrinks into this tile; the closing scene starts from it. */
export const TILE = { size: 230, x: 960, y: 420 };

const LOCK = 12;
const PIN = { length: 4, at: 48, gap: 7 };
const UNLOCK = 98;
const OPEN = UNLOCK + 6;
const SHRINK = 174; // the window is flat and still by now

const MOVES: Move[] = [
  { at: 10, dur: 32, to: { px: 720, py: 500, s: 1.9, cx: 1370, cy: 540, ry: -5, rx: 2 } },
  { at: 42, dur: 70, to: { s: 1.98, ry: -3 } },
  { at: 112, dur: 40, to: { ...CENTER, s: 0.8, cx: 960, cy: 540, rx: 0, ry: 0 } },
];

const isLocked = (frame: number) => frame >= LOCK && frame < OPEN;
const pinField = () => mainWindow()?.querySelector<HTMLInputElement>('input[type="password"]') ?? null;

const actAt = (frame: number) => () => {
  if (!isLocked(frame)) return pinField() === null; // wait until the app itself is back
  const digits = Math.min(PIN.length, Math.max(0, Math.floor((frame - PIN.at) / PIN.gap) + 1));
  return pinField() !== null && ensureValue(pinField(), "2468".slice(0, digits));
};

/** The app dims out, the lock screen comes in, and the app comes back after the PIN. */
function pose(frame: number) {
  return (win: HTMLElement) => {
    const screen = win.firstElementChild as HTMLElement | null;
    if (!screen) return;
    const p = frame < LOCK ? 1 - rise(frame, LOCK - 8, 8) : isLocked(frame) ? rise(frame, LOCK, 14) * (1 - rise(frame, OPEN - 5, 5)) : rise(frame, OPEN, 16);
    screen.style.opacity = String(p);
    if (!isLocked(frame)) poseChatMoved(win, ANSWER_MOVED);
  };
}

const TARGETS = { unlock: () => findText("Unlock", null, true)?.closest("button") };

/** 48–54.5 s: the app locks, the PIN opens it again, and the window closes into the logo's tile. */
export function PrivacyScene({ headline, detail }: { headline: string; detail: string }) {
  const frame = useCurrentFrame();
  const state = { activeId: CHAT.interest, details: [interestDetail(ANSWER)], locked: isLocked(frame) };
  return (
    <Stage dark={1}>
      {frame < SHRINK + 10 && (
        <BrowserWindow theme="dark" start={WIDE} moves={MOVES} product={{ state, act: actAt(frame), pose: pose(frame), targets: TARGETS }}>
          {(at) => <Cursor target={at.unlock} start={{ x: 150, y: 120 }} from={76} press={UNLOCK} to={OPEN - 1} theme="dark" />}
        </BrowserWindow>
      )}
      <Headline headline={headline} detail={detail} from={22} to={120} edge={0.43} theme="dark" />
      <ShrinkToTile />
      <Sfx sound="thump" at={LOCK} volume={0.35} />
      <Sfx sound="whoosh" at={14} volume={0.25} />
      {Array.from({ length: PIN.length }, (_, i) => <Sfx key={i} sound="tick" at={PIN.at + i * PIN.gap} volume={0.22} />)}
      <Sfx sound="click" at={UNLOCK} volume={0.45} />
      <Sfx sound="pop" at={OPEN} volume={0.28} />
      <Sfx sound="whoosh" at={114} volume={0.25} />
      <Sfx sound="swell" at={162} volume={0.4} />
    </Stage>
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
