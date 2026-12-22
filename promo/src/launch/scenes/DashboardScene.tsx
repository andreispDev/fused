import { useCurrentFrame } from "remotion";
import { Meter } from "@/features/dashboard/components/Meter";
import { formatBytes, percentOf } from "@/features/dashboard/lib/format";
import { BrowserWindow, CENTER } from "../components/BrowserWindow";
import { FloatingCard } from "../components/FloatingCard";
import { Headline } from "../components/Headline";
import { Sfx } from "../components/Sfx";
import { Stage } from "../components/Stage";
import { handbookDetail, systemAt, usageAt } from "../data";
import { glide, rise, type Move, type Pose } from "../motion";

export const DASHBOARD_FRAMES = 180;
/** The next scene starts from this pose, so the cut between them can't be seen. */
export const WIDE: Pose = { ...CENTER, s: 1.02, cx: 960, cy: 548, rx: 0, ry: 0 };

const START: Pose = { ...CENTER, s: 0.5, cx: 1010, cy: 1420, rx: 34, ry: -26 };
const MOVES: Move[] = [
  { at: -8, dur: 50, to: { s: 0.86, cx: 960, cy: 560, rx: 8, ry: -13 } },
  { at: 44, dur: 40, to: { px: 720, py: 256, s: 1.72, cx: 1290, cy: 520, rx: 2, ry: -7 } },
  { at: 84, dur: 66, to: { py: 282, s: 1.78, ry: -4 } },
  { at: 146, dur: 33, to: WIDE },
];
const DIALOG = { open: 16, close: 148 };

/** Opens the dashboard and deals its cards in, one after another. */
function poseDashboard(frame: number) {
  return (win: HTMLElement) => {
    const shown = rise(frame, DIALOG.open, 14) * (1 - rise(frame, DIALOG.close, 9));
    // The page behind steps aside, so the two never show through each other.
    const page = win.querySelector<HTMLElement>("main section > :last-child");
    if (page) page.style.opacity = String(frame < DIALOG.close ? 1 - rise(frame, DIALOG.open - 7, 9) : rise(frame, DIALOG.close + 7, 14));
    const overlay = win.querySelector<HTMLElement>(".dialog-overlay");
    const dialog = win.querySelector<HTMLElement>('[role="dialog"]');
    if (overlay) overlay.style.opacity = String(shown);
    if (!dialog) return;
    dialog.style.opacity = String(shown);
    dialog.style.scale = String(0.92 + 0.08 * shown);
    const parts = dialog.querySelectorAll<HTMLElement>("section .grid > div, figure, section:nth-of-type(n+2)");
    parts.forEach((el, i) => {
      const p = rise(frame, DIALOG.open + 2 + i * 2.5, 24);
      el.style.opacity = String(p);
      el.style.translate = `0 ${(1 - p) * 26}px`;
    });
    dialog.querySelectorAll<HTMLElement>("figure .bg-info").forEach((bar, i) => {
      bar.style.transformOrigin = "bottom";
      bar.style.transform = `scaleY(${rise(frame, 62 + i * 2, 26)})`;
    });
  };
}

/** 4–10 s: the browser swings in, the real dashboard opens, its numbers count up. */
export function DashboardScene({ headline, detail }: { headline: string; detail: string }) {
  const frame = useCurrentFrame();
  const count = glide(frame, 34, 78);
  const system = systemAt(rise(frame, 86, 40));
  return (
    <Stage dark={0} glow={glide(frame, 0, 30)}>
      <BrowserWindow
        theme="light"
        start={START}
        moves={MOVES}
        product={{
          state: { dashboard: frame >= DIALOG.open && frame < DIALOG.close + 9 ? { usage: usageAt(count), system } : null, details: [handbookDetail] },
          pose: poseDashboard(frame),
        }}
      />
      <Headline headline={headline} detail={detail} from={54} to={156} edge={0.41}>
        <div style={{ marginTop: 26 }}>
          <FloatingCard at={84} out={144} width={370}>
            <div className="flex flex-col gap-4">
              <Meter label="CPU" percent={Math.round(system.cpu_percent)} detail={`${Math.round(system.cpu_percent)}%`} />
              <Meter label="Memory" percent={percentOf(system.memory_used, system.memory_total)} detail={`${formatBytes(system.memory_used)} of ${formatBytes(system.memory_total)}`} />
            </div>
          </FloatingCard>
        </div>
      </Headline>
      <Sfx sound="pop" at={DIALOG.open} volume={0.3} />
      <Sfx sound="tick" at={26} volume={0.14} />
      <Sfx sound="tick" at={34} volume={0.14} />
      <Sfx sound="tick" at={42} volume={0.14} />
      <Sfx sound="whoosh" at={52} volume={0.3} />
      <Sfx sound="pop" at={86} volume={0.25} />
      <Sfx sound="whoosh" at={154} volume={0.28} />
    </Stage>
  );
}
