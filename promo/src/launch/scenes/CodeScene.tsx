import { useCurrentFrame } from "remotion";
import { ensureTab, findText, press } from "../../film/driver";
import { poseOpening } from "../appPose";
import { BrowserWindow } from "../components/BrowserWindow";
import { Cursor } from "../components/Cursor";
import { Headline } from "../components/Headline";
import { Ring } from "../components/Ring";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { handbookDetail } from "../data";
import { glide, rise, type Move } from "../motion";
import type { ProductState } from "../useProduct";
import { fixAs, PROJECT } from "../workData";
import { WIDE } from "./DashboardScene";
import { openNotePreview } from "./WorkScene";

export const CODE_FRAMES = 285;
type Copy = { headline: string; detail: string };

const PRESS = { folder: 8, fix: 106, approve: 200 };
const FIX_SHOWN = PRESS.fix + 4;

const MOVES: Move[] = [
  { at: 9, dur: 23, to: { px: 850, py: 400, s: 1.45, cx: 1420, cy: 520, ry: -5, rx: 2 } },
  { at: 32, dur: 74, to: { s: 1.5, ry: -3 } },
  { at: 108, dur: 28, to: { py: 500, s: 1.5, cy: 520 } },
  { at: 136, dur: 90, to: { s: 1.54, ry: -2 } },
  { at: 247, dur: 34, to: { s: 1, px: 720, py: 476, cx: 960, cy: 540, rx: 0 } },
  // Edge-on exactly at the cut, at full speed; the assistant scene opens from the other side.
  { at: CODE_FRAMES - 30, dur: 60, to: { ry: 180 } },
];

function stateAt(frame: number): ProductState {
  const projectId = frame < PRESS.folder ? PROJECT.launch : PROJECT.shop;
  return { workspace: { kind: "project", projectId }, details: [handbookDetail], changes: fixAs(frame < PRESS.approve + 3 ? "proposed" : "applied") };
}

const card = () => findText("A database query is built from typed text")?.closest("article");
const diff = () => card()?.querySelector("article");

/** Opens the Problems tab and, from the right frame on, asks for the fix (as the button does). */
const actAt = (frame: number) => () => {
  if (frame < PRESS.folder) return openNotePreview();
  if (!ensureTab("Folder")) return false;
  // The page forgets a shown fix when its tab closes: that is how a frame before it goes back.
  if (frame < FIX_SHOWN && diff()) return ensureTab("Changes");
  if (!ensureTab("Problems") || !card()) return false;
  if (frame < FIX_SHOWN || diff()) return true;
  const fix = findText("Fix this", card())?.closest("button");
  if (fix && !fix.disabled) press(fix);
  return false;
};

const folderMenu = (win: HTMLElement) => win.querySelector<HTMLElement>('[aria-label="Options for folder Online shop"]');
const TARGETS = {
  folder: folderMenu,
  card,
  fix: () => (diff() ? null : findText("Fix this", card())?.closest("button")),
  diff,
  approve: () => (findText("Approve and write", card()) ?? findText("Written", card(), true))?.closest("button, span"),
};

function pose(frame: number) {
  return (win: HTMLElement) => {
    poseOpening(win, frame, frame >= PRESS.folder ? PRESS.folder : -99);
    const menu = folderMenu(win);
    if (menu) menu.style.opacity = frame < PRESS.folder + 12 ? "1" : "";
    const fix = diff();
    if (!fix) return;
    const p = rise(frame, FIX_SHOWN, 20);
    fix.style.opacity = String(p);
    fix.style.translate = `0 ${(1 - p) * 20}px`;
  };
}

/** 31–40.5 s: the code folder's scan finds a problem; the proposed fix is read and approved. */
export function CodeScene({ problems, fixes }: { problems: Copy; fixes: Copy }) {
  const frame = useCurrentFrame();
  return (
    <Stage dark={glide(frame, CODE_FRAMES - 18, 36)}>
      <BrowserWindow theme="light" start={WIDE} moves={MOVES} product={{ state: stateAt(frame), act: actAt(frame), pose: pose(frame), targets: TARGETS }}>
        {(at) => (
          <>
            <Ring rect={at.card} from={38} to={88} pad={5} />
            <Ring rect={at.diff} from={134} to={186} pad={5} />
            <Cursor target={at.folder} start={{ x: 280, y: 160 }} from={0} press={PRESS.folder} to={20} />
            {frame < FIX_SHOWN && <Cursor target={at.fix} start={{ x: -220, y: 170 }} from={88} press={PRESS.fix} to={124} />}
            {frame < PRESS.approve + 3 && <Cursor target={at.approve} start={{ x: -200, y: 190 }} from={182} press={PRESS.approve} to={222} />}
          </>
        )}
      </BrowserWindow>
      <Headline {...problems} from={10} to={108} edge={0.46} />
      <Headline {...fixes} from={116} to={254} edge={0.46} />
      <Sfx sound="click" at={PRESS.folder} volume={0.4} />
      <Sfx sound="whoosh" at={11} volume={0.28} />
      <Sfx sound="tick" at={39} volume={0.22} />
      <Sfx sound="click" at={PRESS.fix} volume={0.4} />
      <Sfx sound="pop" at={FIX_SHOWN + 1} volume={0.25} />
      <Sfx sound="tick" at={135} volume={0.2} />
      <Sfx sound="click" at={PRESS.approve} volume={0.4} />
      <Sfx sound="chime" at={PRESS.approve + 4} volume={0.16} frames={60} />
      <Sfx sound="swell" at={CODE_FRAMES - 28} volume={0.4} />
    </Stage>
  );
}
