import { useCurrentFrame } from "remotion";
import { ensureTab, ensureValue, findText, mainWindow, press } from "../../film/driver";
import { poseOpening } from "../appPose";
import { BrowserWindow } from "../components/BrowserWindow";
import { Cursor } from "../components/Cursor";
import { Headline } from "../components/Headline";
import { Ring } from "../components/Ring";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { handbookDetail } from "../data";
import type { Move } from "../motion";
import type { ProductState } from "../useProduct";
import { FILLED, PROJECT, REQUEST } from "../workData";
import { WIDE } from "./DashboardScene";

export const WORK_FRAMES = 320;
type Copy = { headline: string; detail: string };

const PRESS = { documents: 8, fill: 84, notes: 172 };
const TYPING = { at: 30, dur: 42 };
const FILL = { at: 90, gap: 5 };

const NAV = { px: 620, py: 476, s: 1.12, cx: 860, cy: 548, rx: 0, ry: 0 };
const MOVES: Move[] = [
  { at: 9, dur: 23, to: { px: 800, py: 330, s: 1.38, cx: 1355, cy: 500, ry: -5, rx: 2 } },
  { at: 32, dur: 118, to: { py: 350, s: 1.42, ry: -3 } },
  { at: 152, dur: 18, to: NAV },
  { at: 173, dur: 23, to: { px: 800, py: 310, s: 1.45, cx: 1365, cy: 520, ry: -5, rx: 2 } },
  { at: 196, dur: 88, to: { s: 1.5, ry: -3 } },
  { at: 284, dur: 33, to: WIDE },
];

function stateAt(frame: number): ProductState {
  const details = [handbookDetail];
  if (frame < PRESS.documents) return { workspace: { kind: "today" }, details };
  if (frame < PRESS.notes) return { workspace: { kind: "documents" }, details };
  return { workspace: { kind: "project", projectId: PROJECT.launch }, details };
}

const field = (name: string) =>
  [...(mainWindow()?.querySelectorAll('section[aria-label="Fields"] .grid label') ?? [])].find((l) => l.textContent === name)?.querySelector("input") ?? null;

/** Fills the real form for this frame: the request is typed, then the fields come in one by one. */
function fillForm(frame: number): boolean {
  if (!ensureTab("Templates")) return false;
  const typed = Math.round(REQUEST.length * Math.min(1, Math.max(0, (frame - TYPING.at) / TYPING.dur)));
  const request = mainWindow()?.querySelector<HTMLTextAreaElement>('section[aria-label="Fields"] textarea') ?? null;
  if (!ensureValue(request, REQUEST.slice(0, typed))) return false;
  return FILLED.every(([name, value], i) => ensureValue(field(name), frame >= FILL.at + i * FILL.gap ? value : ""));
}

export function openNotePreview(): boolean {
  if (!ensureTab("Notes")) return false;
  const preview = mainWindow()?.querySelector('main button[aria-label="Preview"]');
  if (!preview) return true;
  press(preview);
  return false;
}

const actAt = (frame: number) => () => {
  if (frame < PRESS.documents) return true;
  return frame < PRESS.notes ? fillForm(frame) : openNotePreview();
};

const folderMenu = (win: HTMLElement) => win.querySelector<HTMLElement>('[aria-label="Options for folder Spring launch"]');
const TARGETS = {
  documents: (win: HTMLElement) => [...win.querySelectorAll("nav button")].find((b) => b.textContent === "Documents"),
  fill: () => findText("Fill with the Writer")?.closest("button"),
  fields: (win: HTMLElement) => win.querySelector('section[aria-label="Fields"] .grid'),
  folder: folderMenu,
};

/** Shows the folder's "⋯" button, which the app only shows on hover. */
function pose(frame: number) {
  return (win: HTMLElement) => {
    poseOpening(win, frame, frame >= PRESS.notes ? PRESS.notes : frame >= PRESS.documents ? PRESS.documents : -99);
    const menu = folderMenu(win);
    if (menu) menu.style.opacity = frame > PRESS.notes - 14 && frame < PRESS.notes + 12 ? "1" : "";
  };
}

/** 20.5–31 s: a Word template fills itself in from one sentence; then a project's notes. */
export function WorkScene({ templates, notes }: { templates: Copy; notes: Copy }) {
  const frame = useCurrentFrame();
  return (
    <Stage dark={0}>
      <BrowserWindow theme="light" start={WIDE} moves={MOVES} product={{ state: stateAt(frame), act: actAt(frame), pose: pose(frame), targets: TARGETS }}>
        {(at) => (
          <>
            <Ring rect={at.fields} from={118} to={152} pad={10} />
            <Cursor target={at.documents} start={{ x: 300, y: -180 }} from={0} press={PRESS.documents} to={20} />
            <Cursor target={at.fill} start={{ x: 240, y: 130 }} from={68} press={PRESS.fill} to={98} />
            <Cursor target={at.folder} start={{ x: 280, y: 200 }} from={155} press={PRESS.notes} to={184} />
          </>
        )}
      </BrowserWindow>
      <Headline {...templates} from={10} to={160} edge={0.46} />
      <Headline {...notes} from={174} to={292} edge={0.46} />
      <Sfx sound="click" at={PRESS.documents} volume={0.4} />
      <Sfx sound="whoosh" at={11} volume={0.28} />
      <Sfx sound="typing" at={TYPING.at} volume={0.26} frames={TYPING.dur} />
      <Sfx sound="click" at={PRESS.fill} volume={0.4} />
      {FILLED.map(([name], i) => <Sfx key={name} sound="tick" at={FILL.at + i * FILL.gap} volume={0.14} />)}
      <Sfx sound="whoosh" at={152} volume={0.2} />
      <Sfx sound="click" at={PRESS.notes} volume={0.4} />
      <Sfx sound="whoosh" at={175} volume={0.28} />
      <Sfx sound="whoosh" at={286} volume={0.2} />
    </Stage>
  );
}
