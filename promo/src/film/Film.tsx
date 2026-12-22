// The whole film: stage, camera, the real app windows, highlight explainers, cards and titles.
import {
  Bell, BookOpen, Calendar, CheckSquare, FileDiff, FileText, Files, Folder, Gauge, KeyRound,
  LayoutTemplate, List, Lock, MessageSquare, NotebookPen, PenLine, Pin, ScanSearch, Search,
  ShieldCheck, SlidersHorizontal, Sparkles, SpellCheck, User, WandSparkles, WifiOff, type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Img, staticFile, useCurrentFrame } from "remotion";
import "../film.css";
import { APP_H, APP_W, FilmApp } from "../app/FilmApp";
import { useDirector, type Measured } from "./Director";
import { CAMERA, CARDS, FPS, HIGHLIGHTS, seg, uiAt, type Cam, type Card, type Highlight } from "./timeline";

const ICONS: Record<string, LucideIcon> = {
  bell: Bell, book: BookOpen, calendar: Calendar, check: CheckSquare, diff: FileDiff, file: FileText,
  files: Files, folder: Folder, gauge: Gauge, key: KeyRound, layout: LayoutTemplate, list: List,
  lock: Lock, chat: MessageSquare, notebook: NotebookPen, pen: PenLine, pin: Pin, scan: ScanSearch,
  search: Search, shield: ShieldCheck, sliders: SlidersHorizontal, sparkles: Sparkles, spell: SpellCheck,
  user: User, wand: WandSparkles,
};

const EASE = Easing.bezier(0.65, 0, 0.35, 1);
const OUT = Easing.bezier(0.22, 1, 0.36, 1);
const SPRING = Easing.bezier(0.34, 1.4, 0.64, 1);
const ui = (p: number, from: number, to: number, ease = OUT) => from + (to - from) * ease(p);

// ---- camera ----
type CamState = Required<Cam>;
function camAt(t: number): CamState {
  const full = (k: Cam): CamState => ({ rx: 0, ry: 0, cx: 960, cy: 540, ...k });
  const i = CAMERA.findIndex((k) => k.t > t);
  if (i === -1) return full(CAMERA[CAMERA.length - 1]!);
  if (i === 0) return full(CAMERA[0]!);
  const a = full(CAMERA[i - 1]!);
  const b = full(CAMERA[i]!);
  const p = EASE(seg(t, a.t, b.t));
  const mix = (x: number, y: number) => x + (y - x) * p;
  // Zoom moves in log space, so pushing in and pulling out feel even.
  const s = Math.exp(mix(Math.log(a.s), Math.log(b.s)));
  return { t, px: mix(a.px, b.px), py: mix(a.py, b.py), s, rx: mix(a.rx, b.rx), ry: mix(a.ry, b.ry), cx: mix(a.cx, b.cx), cy: mix(a.cy, b.cy) };
}

/** Screen point of a window point (camera tilt is zero whenever explainers show). */
const toScreen = (c: CamState, x: number, y: number) => ({ x: c.cx + (x - c.px) * c.s, y: c.cy + (y - c.py) * c.s });

function cameraStyle(c: CamState, blur: number): CSSProperties {
  return {
    position: "absolute",
    left: c.cx - c.px,
    top: c.cy - c.py,
    width: APP_W,
    height: APP_H,
    transformOrigin: `${c.px}px ${c.py}px`,
    // Flat shots stay 2D: a 3D layer can paint scrolled boxes at a stale offset.
    transform: Math.abs(c.rx) + Math.abs(c.ry) > 0.01 ? `perspective(2400px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) scale(${c.s})` : `scale(${c.s})`,
    filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
  };
}

/** A little blur while the camera moves fast, like a real lens. */
function motionBlur(t: number) {
  const a = camAt(t - 1 / FPS);
  const b = camAt(t);
  const move = Math.hypot((b.px - a.px) * b.s, (b.py - a.py) * b.s, (b.cx - a.cx), (b.cy - a.cy)) + Math.abs(Math.log(b.s / a.s)) * 900;
  return Math.min(2.2, Math.max(0, (move - 8) * 0.05));
}

// ---- highlight explainer ----
function Explainer({ h, rect, c, t, dark }: { h: Highlight; rect: { x: number; y: number; w: number; h: number }; c: CamState; t: number; dark: boolean }) {
  const pin = seg(t, h.from, h.from + 0.45);
  const pout = seg(t, h.to - 0.35, h.to);
  const vis = OUT(pin) * (1 - OUT(pout));
  if (vis <= 0) return null;
  const pad = h.pad ?? 8;
  const a = toScreen(c, rect.x - pad, rect.y - pad);
  const b = toScreen(c, rect.x + rect.w + pad, rect.y + rect.h + pad);
  const ring = { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
  const W = 480;
  // Beside the ring when there is room; otherwise inside the frame's edge, over the ring.
  const fitsRight = b.x + 64 + W < 1880;
  const fitsLeft = a.x - 64 - W > 40;
  const right = h.side === "left" ? !fitsLeft : fitsRight || !fitsLeft;
  const cardX = right ? Math.min(b.x + 64, 1880 - W) : Math.max(a.x - 64 - W, 40);
  const midY = Math.min(900, Math.max(180, (a.y + b.y) / 2));
  const Icon = ICONS[h.icon] ?? Sparkles;
  const enter = SPRING(seg(t, h.from + 0.12, h.from + 0.62));
  const lead = OUT(seg(t, h.from + 0.4, h.from + 0.75));
  const ringScale = ui(pin, 1.06, 1);
  return (
    <>
      <div
        style={{
          position: "absolute", ...ring, borderRadius: 14,
          boxShadow: `0 0 0 4000px rgba(5,5,5,${0.5 * vis})`,
          outline: `${dark ? 2 : 2.5}px solid ${dark ? `rgba(255,255,255,${vis})` : `rgba(17,17,17,${0.85 * vis})`}`,
          outlineOffset: 0, scale: String(ringScale),
        }}
      />
      <div
        style={{
          position: "absolute", top: midY, height: 2, background: `rgba(255,255,255,${0.9 * vis})`,
          left: right ? b.x : cardX + W, width: (64 * lead), transformOrigin: right ? "left" : "right",
          ...(right ? {} : { left: a.x - 64 * lead }),
        }}
      />
      <div
        style={{
          position: "absolute", left: cardX, top: midY, width: W, translate: `${(1 - enter) * (right ? 30 : -30)}px -50%`,
          opacity: vis, background: "#ffffff", color: "#111111", borderRadius: 16, padding: "24px 28px 26px",
          boxShadow: "0 30px 80px -20px rgba(0,0,0,.55), 0 0 0 1px rgba(0,0,0,.06)", fontFamily: "var(--font-sans)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 21, fontWeight: 500, color: "#4f4f4f" }}>
          <Icon size={24} strokeWidth={1.75} />
          {h.label}
        </div>
        <div style={{ fontSize: 36, fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.15, marginTop: 10 }}>{h.title}</div>
        {h.line && <div style={{ fontSize: 24, lineHeight: 1.4, color: "#4f4f4f", marginTop: 10 }}>{h.line}</div>}
        {h.chips && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
            {h.chips.map((chip, i) => (
              <span key={chip} style={{ fontSize: 19, fontWeight: 500, border: "1px solid #d0d0d0", borderRadius: 999, padding: "4px 14px", color: "#4f4f4f", opacity: OUT(seg(t, h.from + 0.5 + i * 0.08, h.from + 0.8 + i * 0.08)) }}>
                {chip}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// ---- chapter card: sweeps across, the app changes behind it ----
function ChapterCard({ card, t }: { card: Card; t: number }) {
  if (t < card.from || t >= card.to) return null;
  const pin = EASE(seg(t, card.from, card.from + 0.42));
  const pout = EASE(seg(t, card.to - 0.42, card.to));
  const clip = pout > 0 ? `inset(0 ${pout * 100}% 0 0)` : `inset(0 0 0 ${(1 - pin) * 100}%)`;
  const Icon = ICONS[card.icon] ?? Sparkles;
  const drift = ui(seg(t, card.from, card.to), 40, -40, (x) => x);
  return (
    <AbsoluteFill style={{ background: "#0b0b0b", clipPath: clip, alignItems: "center", justifyContent: "center", color: "#f4f4f4", fontFamily: "var(--font-sans)" }}>
      <div style={{ translate: `${drift}px 0`, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 500, color: "#b8b8b8" }}>
          <Icon size={36} strokeWidth={1.75} />
          {card.kicker}
        </div>
        <div style={{ fontSize: 124, fontWeight: 650, letterSpacing: "-0.04em" }}>{card.title}</div>
      </div>
    </AbsoluteFill>
  );
}

// ---- screen text ----
function Line({ t, from, to, children, style }: { t: number; from: number; to: number; children: ReactNode; style?: CSSProperties }) {
  const pin = OUT(seg(t, from, from + 0.7));
  const pout = OUT(seg(t, to - 0.4, to));
  const vis = pin * (1 - pout);
  if (vis <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, textAlign: "center", color: "#f4f4f4", fontFamily: "var(--font-sans)", fontWeight: 650, letterSpacing: "-0.035em", opacity: vis, translate: `0 ${(1 - pin) * 26}px`, filter: `blur(${(1 - pin) * 8}px)`, ...style }}>
      {children}
    </div>
  );
}

function WifiBadge({ t }: { t: number }) {
  const vis = OUT(seg(t, 5.2, 5.8)) * (1 - OUT(seg(t, 156.6, 157.2)));
  if (vis <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 44, bottom: 40, display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 999, background: "rgba(28,28,28,.92)", color: "#e4e4e4", fontSize: 22, fontWeight: 500, fontFamily: "var(--font-sans)", opacity: vis, boxShadow: "0 0 0 1px rgba(255,255,255,.12)" }}>
      <WifiOff size={22} strokeWidth={1.75} /> Wi-Fi off
    </div>
  );
}

function EndCard({ t }: { t: number }) {
  if (t < 160.6) return null;
  const bg = OUT(seg(t, 160.6, 161.2));
  const icon = SPRING(seg(t, 161.0, 161.7));
  const wipe = OUT(seg(t, 161.4, 162.2));
  return (
    <AbsoluteFill style={{ background: `rgba(11,11,11,${bg})`, alignItems: "center", justifyContent: "center", gap: 36, fontFamily: "var(--font-sans)", color: "#f4f4f4" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Img src={staticFile("icon.svg")} style={{ width: 168, height: 168, borderRadius: 38, scale: String(0.6 + 0.4 * icon), opacity: icon }} />
        <div style={{ fontSize: 120, fontWeight: 650, letterSpacing: "-0.04em", clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>Train of Thoughts</div>
      </div>
      <div style={{ fontSize: 36, color: "#b8b8b8", fontWeight: 500, opacity: OUT(seg(t, 162.2, 162.8)) }}>Offline AI for confidential work, and everyday work</div>
      <div style={{ position: "absolute", bottom: 90, fontSize: 26, color: "#969696", opacity: OUT(seg(t, 162.6, 163.2)) }}>All names and data in this film are fictional.</div>
    </AbsoluteFill>
  );
}

function Stage({ t }: { t: number }) {
  const light = OUT(seg(t, 6, 9));
  return (
    <AbsoluteFill style={{ background: "#0b0b0b" }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 50% at 50% 100%, rgba(255,255,255,${0.09 * light}), transparent 70%)` }} />
    </AbsoluteFill>
  );
}

function Explainers({ t, c, measured, dark }: { t: number; c: CamState; measured: Measured; dark: boolean }) {
  return (
    <AbsoluteFill data-film-overlay>
      {HIGHLIGHTS.map((h) => {
        const r = measured.get(h);
        return r && t >= h.from && t < h.to ? <Explainer key={h.from} h={h} rect={r} c={c} t={t} dark={dark} /> : null;
      })}
    </AbsoluteFill>
  );
}

/** The second window, behind and to the side, in the hero shots. */
function SecondWindow({ t }: { t: number }) {
  const show = (t >= 7 && t < 14.2) || t >= 156.6;
  if (!show) return null;
  const vis = t < 14.2 ? OUT(seg(t, 7.2, 8.6)) * (1 - OUT(seg(t, 13.4, 14))) : OUT(seg(t, 156.8, 158.2));
  const theme = t < 14.2 ? "light" : "light";
  const c: CamState = { t, px: 720, py: 450, s: 0.6, rx: 6, ry: -26, cx: ui(vis, 1500, 1300), cy: t < 14.2 ? 520 : 620 };
  return (
    <div data-film-camera style={{ ...cameraStyle(c, 0), opacity: vis }}>
      <FilmApp theme={theme} role="second" style={{ boxShadow: "0 40px 120px -20px rgba(0,0,0,.8)" }} />
    </div>
  );
}

export const Film = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const measured = useDirector();
  const state = uiAt(t);
  const c = camAt(t);
  const shine = 0.14 * (1 - seg(t, 0, 7));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Stage t={t} />
      <SecondWindow t={t} />
      <div data-film-camera style={cameraStyle(c, motionBlur(t))}>
        <FilmApp
          theme={state.theme}
          style={{ boxShadow: `0 50px 140px -30px rgba(0,0,0,.85), 0 0 0 1px rgba(255,255,255,${0.06 + shine})` }}
        />
      </div>
      <Explainers t={t} c={c} measured={measured} dark={state.theme === "dark"} />
      <Line t={t} from={0.4} to={3.4} style={{ top: 150, fontSize: 84 }}>Some files can never go online.</Line>
      <Line t={t} from={3.4} to={6.6} style={{ top: 150, fontSize: 84 }}>So the AI comes to them.</Line>
      <Line t={t} from={8.2} to={13.4} style={{ top: 840, fontSize: 112 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 34 }}>
          <Img src={staticFile("icon.svg")} style={{ width: 110, height: 110, borderRadius: 26 }} /> Train of Thoughts
        </span>
      </Line>
      <Line t={t} from={9.2} to={13.4} style={{ top: 980, fontSize: 34, fontWeight: 500, color: "#b8b8b8", letterSpacing: "-0.01em" }}>
        Private AI that runs on your own computer.
      </Line>
      <Line t={t} from={157.6} to={160.8} style={{ top: 120, fontSize: 96 }}>Private. Offline. Ready for any task.</Line>
      <WifiBadge t={t} />
      {CARDS.map((card) => (
        <ChapterCard key={card.from} card={card} t={t} />
      ))}
      <EndCard t={t} />
    </AbsoluteFill>
  );
};

export const FILM_FRAMES = 165 * FPS;
