import type { LabelSpec } from "../components/Feature";
import type { CameraKey } from "../lib/camera";
import type { ClipData, Segment } from "../lib/clip";
import clearer from "../clips/clearer.json";
import explain from "../clips/explain.json";
import grammar from "../clips/grammar.json";
import document from "../clips/document.json";
import refusal from "../clips/refusal.json";
import picture from "../clips/picture.json";
import search from "../clips/search.json";
import organize from "../clips/organize.json";
import settings from "../clips/settings.json";
import dashboard from "../clips/dashboard.json";
import lock from "../clips/lock.json";

/** One feature scene: which recording, which parts of it, where the camera looks, what the labels say. */
export type FeatureScene = {
  name: string;
  clip: string;
  data: ClipData;
  segments: Segment[];
  camera: CameraKey[];
  labels: LabelSpec[];
};

export const sceneSeconds = (s: FeatureScene) => s.segments.reduce((sum, x) => sum + x.dur, 0);

// Clearer: menu opens 2.9 s, Table 4.55 s, Explain again 7.66 s; the table fills in by 34 s.
export const CLEARER: FeatureScene = {
  name: "Make it clearer",
  clip: "clearer",
  data: clearer,
  segments: [
    { dur: 5.2, src: 2.3, rate: 1.1 },
    { dur: 4.6, src: 21.5, rate: 3.2 },
  ],
  camera: [
    { t: 0, x: 680, y: 600, z: 1.45 },
    { t: 5.2, x: 690, y: 500, z: 1.3, dur: 0.6 },
  ],
  labels: [
    { text: "Still unclear? Pick what would help", at: 0.35, out: 4.9 },
    { text: "It explains again, now with a table", at: 5.6, out: 9.5 },
  ],
};

// Explain: the drag over "carbon dioxide" ends at 6.2 s, the chip is clicked at 7.24 s, the answer lands by 11.3 s.
export const EXPLAIN: FeatureScene = {
  name: "Explain a word",
  clip: "explain",
  data: explain,
  segments: [
    { dur: 4.1, src: 3.5, rate: 1 },
    { dur: 2.1, src: 7.6, rate: 1.95 },
    { dur: 2.0, src: 11.75, rate: 1 },
  ],
  camera: [
    { t: 0, x: 640, y: 420, z: 1.55 },
    { t: 4.0, x: 720, y: 450, z: 1.4, dur: 0.6 },
  ],
  labels: [
    { text: "Stuck on a word? Highlight it", at: 0.3, out: 3.9 },
    { text: "A short, plain explanation", at: 4.4, out: 7.7 },
  ],
};

// Grammar: typing 1.9–8.5 s, suggestions 17.6 s, Apply all 20.9 s, Better ways 25.75 s, rewrites 28.9 s.
export const GRAMMAR: FeatureScene = {
  name: "Grammar",
  clip: "grammar",
  data: grammar,
  segments: [
    { dur: 2.8, src: 1.6, rate: 2.5 },
    { dur: 2.0, src: 16.9, rate: 1 },
    { dur: 1.8, src: 20.3, rate: 1 },
    { dur: 3.0, src: 25.2, rate: 1.6 },
    { dur: 1.0, src: 30.5, rate: 1 },
  ],
  camera: [
    { t: 0, x: 690, y: 800, z: 1.4 },
    { t: 2.6, x: 1250, y: 420, z: 1.3, dur: 0.6 },
    { t: 6.6, x: 1250, y: 470, z: 1.36, dur: 0.6 },
  ],
  labels: [
    { text: "Write in English. It checks as you type", at: 0.3, out: 2.6 },
    { text: "Every fix, explained in plain words", at: 3.1, out: 6.4 },
    { text: "Then better ways to say it", at: 6.9, out: 10.4 },
  ],
};

// Document: attach 3.95 s, indexed by ~9 s, question typed 10–12.9 s, answer done ~45 s with page sources.
export const DOCUMENT: FeatureScene = {
  name: "Document mode",
  clip: "document",
  data: document,
  segments: [
    { dur: 2.2, src: 3.2, rate: 2.5 },
    { dur: 2.2, src: 9.6, rate: 1.5 },
    { dur: 2.8, src: 13, rate: 7.5 },
    { dur: 1.8, src: 46, rate: 1 },
  ],
  camera: [
    { t: 0, x: 690, y: 690, z: 1.4 },
    { t: 4.4, x: 690, y: 380, z: 1.3, dur: 0.6 },
    { t: 7.2, x: 690, y: 520, z: 1.36, dur: 0.6 },
  ],
  labels: [
    { text: "Import your notes: PDF, Word, slides, sheets", at: 0.3, out: 4.2 },
    { text: "Answers come only from your file", at: 4.6, out: 9.0 },
  ],
};

// Refusal: Sources opened at 5.66 s, the World Cup question sent at 11.4 s, the fixed refusal at ~15 s.
export const REFUSAL: FeatureScene = {
  name: "Stays in the document",
  clip: "refusal",
  data: refusal,
  segments: [
    { dur: 2.2, src: 5.0, rate: 1.4 },
    { dur: 2.0, src: 9.3, rate: 1.1 },
    { dur: 2.6, src: 13.6, rate: 1 },
  ],
  camera: [
    { t: 0, x: 690, y: 470, z: 1.4 },
    { t: 4.0, x: 690, y: 580, z: 1.4, dur: 0.6 },
  ],
  labels: [
    { text: "It shows which pages it used", at: 0.3, out: 3.8 },
    { text: "Not in your file? It says so, plainly", at: 4.3, out: 6.8 },
  ],
};

// Picture: the whiteboard photo attached at 4.7 s, read by ~110 s, question at 112–114.7 s, answer writes 134–148 s.
export const PICTURE: FeatureScene = {
  name: "Pictures",
  clip: "picture",
  data: picture,
  segments: [
    { dur: 2.0, src: 3.6, rate: 1.3 },
    { dur: 1.4, src: 108.4, rate: 2.4 },
    { dur: 1.8, src: 111.8, rate: 1.6 },
    { dur: 2.6, src: 133.5, rate: 5.6 },
  ],
  camera: [
    { t: 0, x: 690, y: 690, z: 1.45 },
    { t: 5.2, x: 690, y: 430, z: 1.3, dur: 0.6 },
  ],
  labels: [
    { text: "Even a photo of the whiteboard", at: 0.3, out: 3.2 },
    { text: "It reads the picture, then answers", at: 3.6, out: 7.6 },
  ],
};

// Search: Ctrl+K at 1.34 s, typed by 5.6 s, a result clicked at 7.07 s, the answer flashes in place.
export const SEARCH: FeatureScene = {
  name: "Search",
  clip: "search",
  data: search,
  segments: [
    { dur: 2.6, src: 0.9, rate: 1.8 },
    { dur: 2.2, src: 5.6, rate: 1 },
    { dur: 1.2, src: 8.0, rate: 1 },
  ],
  camera: [
    { t: 0, x: 720, y: 360, z: 1.45 },
    { t: 2.6, x: 720, y: 420, z: 1.35, dur: 0.6 },
    { t: 4.6, x: 690, y: 380, z: 1.3, dur: 0.6 },
  ],
  labels: [
    { text: "Ctrl+K finds anything you asked", at: 0.3, out: 3.0 },
    { text: "and jumps straight to it", at: 3.4, out: 5.9 },
  ],
};

// Organize: the chat's menu at 1.76 s, Move to folder 3.52 s, Biology 5.38 s.
export const ORGANIZE: FeatureScene = {
  name: "Folders",
  clip: "organize",
  data: organize,
  segments: [{ dur: 5.0, src: 0.6, rate: 1.05 }],
  camera: [
    { t: 0, x: 600, y: 330, z: 1.55 },
    { t: 3.0, x: 640, y: 450, z: 1.45, dur: 0.6 },
  ],
  labels: [{ text: "Keep chats tidy in folders", at: 0.3, out: 4.8, x: 1440 }],
};

// Settings: tabs clicked 4.6–13.2 s, Dark at 16 s.
export const SETTINGS: FeatureScene = {
  name: "Settings",
  clip: "settings",
  data: settings,
  segments: [
    { dur: 2.6, src: 2.9, rate: 4.2 },
    { dur: 2.5, src: 14.6, rate: 1.3 },
  ],
  camera: [{ t: 0, x: 720, y: 440, z: 1.3 }],
  labels: [
    { text: "Every option has a sensible default", at: 0.3, out: 2.5 },
    { text: "Dark mode, bigger text, an easy-read font", at: 2.9, out: 5.0 },
  ],
};

// Dashboard: opened at 1.76 s, numbers in by 2.4 s.
export const DASHBOARD: FeatureScene = {
  name: "Dashboard",
  clip: "dashboard",
  data: dashboard,
  segments: [{ dur: 3.2, src: 2.4, rate: 1 }],
  // Pulled back: the dashboard is taller than a close shot, so show the whole window on the paper.
  camera: [{ t: 0, x: 720, y: 450, z: 1.0 }],
  labels: [{ text: "Your usage and model speed", at: 0.3, out: 3.1, x: 1460, y: 120 }],
};

// Lock: PIN typed 6.2–8.5 s (the half-typed repeat is skipped), Turn on 9.56 s, Lock now 12.72 s, unlocked 18.23 s.
export const LOCK: FeatureScene = {
  name: "PIN lock",
  clip: "lock",
  data: lock,
  segments: [
    { dur: 1.6, src: 5.0, rate: 1.6 },
    { dur: 1.2, src: 8.6, rate: 1.2 },
    { dur: 1.6, src: 12.3, rate: 1 },
    { dur: 1.8, src: 15.2, rate: 1.8 },
  ],
  camera: [
    { t: 0, x: 720, y: 380, z: 1.35 },
    { t: 2.8, x: 720, y: 470, z: 1.3, dur: 0.6 },
  ],
  labels: [
    { text: "Lock your chats with a PIN", at: 0.3, out: 2.7 },
    { text: "Encrypted, on this computer", at: 3.0, out: 6.1 },
  ],
};
