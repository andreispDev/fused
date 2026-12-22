import { useCurrentFrame } from "remotion";
import { findText } from "../../film/driver";
import { BrowserWindow } from "../components/BrowserWindow";
import { Cursor } from "../components/Cursor";
import { Headline } from "../components/Headline";
import { Ring } from "../components/Ring";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { CHAT, GRAMMAR_TEXT, handbookDetail } from "../data";
import { glide, rise, type Move } from "../motion";
import type { ProductState } from "../useProduct";
import { WIDE } from "./DashboardScene";

export const FEATURES_FRAMES = 240;
type Copy = { headline: string; detail: string };
type Props = { documents: Copy; grammar: Copy; today: Copy };

/** Frames when the cursor presses each page's button. */
const PRESS = { documents: 8, grammar: 75, today: 153 };
const TYPING = { at: 77, dur: 18 };

const NAV = { px: 620, py: 476, s: 1.12, cx: 860, cy: 548, rx: 0, ry: 0 };
const MOVES: Move[] = [
  { at: 9, dur: 23, to: { px: 693, py: 300, s: 1.24, cx: 1325, cy: 520, ry: -5, rx: 2 } },
  { at: 30, dur: 32, to: { s: 1.27, ry: -3 } },
  { at: 58, dur: 17, to: NAV },
  { at: 90, dur: 23, to: { px: 1290, py: 330, s: 2, cx: 1310, cy: 520, ry: -5, rx: 2 } },
  { at: 112, dur: 28, to: { s: 2.05, ry: -3 } },
  { at: 136, dur: 17, to: NAV },
  { at: 154, dur: 22, to: { px: 560, py: 260, s: 1.72, cx: 1300, cy: 520, ry: -5, rx: 2 } },
  { at: 206, dur: 32, to: { s: 1, px: 720, py: 476, cx: 960, cy: 540, rx: 0 } },
  // Edge-on exactly at the cut, at full speed; the assistant scene opens from the other side.
  { at: FEATURES_FRAMES - 30, dur: 60, to: { ry: 180 } },
];

function stateAt(frame: number): ProductState {
  if (frame < PRESS.documents) return { details: [handbookDetail] };
  if (frame < PRESS.grammar) return { activeId: CHAT.handbook, details: [handbookDetail] };
  if (frame < PRESS.today) {
    const typed = Math.round(GRAMMAR_TEXT.length * Math.min(1, Math.max(0, (frame - TYPING.at) / TYPING.dur)));
    return { draft: GRAMMAR_TEXT.slice(0, typed), details: [handbookDetail] };
  }
  return { workspace: { kind: "today" }, details: [handbookDetail] };
}

/** A page fades and lifts in after its button is pressed; grammar cards arrive one by one. */
function posePages(frame: number) {
  const last = [PRESS.today, PRESS.grammar, PRESS.documents].find((at) => frame >= at) ?? -99;
  return (win: HTMLElement) => {
    const page = win.querySelector<HTMLElement>("main section > :last-child");
    const p = rise(frame, last, 14);
    if (page) {
      page.style.opacity = String(p);
      page.style.translate = `0 ${(1 - p) * 14}px`;
    }
    win.querySelectorAll<HTMLElement>('ul[aria-label="Grammar suggestions"] > li').forEach((li, i) => {
      const card = rise(frame, TYPING.at + TYPING.dur + 1 + i * 5, 20);
      li.style.opacity = String(card);
      li.style.translate = `0 ${(1 - card) * 24}px`;
    });
  };
}

const TARGETS = {
  chat: (win: HTMLElement) => win.querySelector('button[title="Employee handbook"]'),
  newChat: () => findText("New chat")?.closest("button"),
  todayButton: (win: HTMLElement) => [...win.querySelectorAll("nav button")].find((b) => b.textContent?.startsWith("Today")),
  sources: () => findText("Sources", mainColumn(), true)?.closest("details"),
  fix: (win: HTMLElement) => win.querySelector('ul[aria-label="Grammar suggestions"] > li'),
  due: () => findText("Due today", mainColumn(), true)?.closest("section"),
};
const mainColumn = () => document.querySelector('[data-film-window="main"] main');

/** 10–18 s: three real pages; the cursor opens each one from the sidebar and the camera leans in. */
export function FeaturesScene({ documents, grammar, today }: Props) {
  const frame = useCurrentFrame();
  return (
    <Stage dark={glide(frame, FEATURES_FRAMES - 18, 36)}>
      <BrowserWindow theme="light" start={WIDE} moves={MOVES} product={{ state: stateAt(frame), pose: posePages(frame), targets: TARGETS }}>
        {(at) => (
          <>
            <Ring rect={at.sources} from={30} to={58} pad={4} />
            <Ring rect={at.fix} from={112} to={138} pad={3} />
            <Ring rect={at.due} from={174} to={206} pad={8} maxW={520} />
            <Cursor target={at.chat} start={{ x: 260, y: 170 }} from={0} press={PRESS.documents} to={20} />
            <Cursor target={at.newChat} start={{ x: 300, y: 260 }} from={59} press={PRESS.grammar} to={88} />
            <Cursor target={at.todayButton} start={{ x: 320, y: -220 }} from={137} press={PRESS.today} to={166} />
          </>
        )}
      </BrowserWindow>
      <Headline {...documents} from={10} to={66} edge={0.462} />
      <Headline {...grammar} from={89} to={146} edge={0.56} />
      <Headline {...today} from={154} to={213} edge={0.485} />
      <Sfx sound="click" at={PRESS.documents} volume={0.4} />
      <Sfx sound="whoosh" at={11} volume={0.28} />
      <Sfx sound="tick" at={31} volume={0.22} />
      <Sfx sound="whoosh" at={58} volume={0.2} />
      <Sfx sound="click" at={PRESS.grammar} volume={0.4} />
      <Sfx sound="typing" at={TYPING.at} volume={0.24} frames={TYPING.dur} />
      <Sfx sound="whoosh" at={91} volume={0.28} />
      <Sfx sound="pop" at={TYPING.at + TYPING.dur + 2} volume={0.25} />
      <Sfx sound="whoosh" at={136} volume={0.2} />
      <Sfx sound="click" at={PRESS.today} volume={0.4} />
      <Sfx sound="whoosh" at={155} volume={0.28} />
      <Sfx sound="tick" at={175} volume={0.22} />
      <Sfx sound="swell" at={FEATURES_FRAMES - 28} volume={0.4} />
    </Stage>
  );
}
