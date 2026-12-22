// The film, second by second: what the app shows, where the camera looks, and what is explained.
import type { Workspace } from "@/shared/lib/workspaceStore";
import type { ConversationDetail, Message } from "@/shared/types/api";
import * as F from "../app/fixtures";
import {
  closeDialogs,
  dialog,
  ensureProjectDialog,
  ensureScrolledTo,
  ensureTab,
  ensureValue,
  findText,
  mainWindow,
  press,
} from "./driver";

export const FPS = 30;
export const LENGTH = 165; // seconds

// ---- small timing helpers ----
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inside = (t: number, a: number, b: number) => t >= a && t < b;

/** The first `p` of a text, cut at a word so it reads like streaming. */
function upTo(text: string, p: number): string {
  if (p >= 1) return text;
  const cut = text.lastIndexOf(" ", Math.floor(text.length * p));
  return cut <= 0 ? "" : text.slice(0, cut);
}

/** A chat whose messages (and files) appear over time. */
function chatAt(id: string, t: number, plan: { at: number; until?: number }[], files?: { a: number; b: number }): ConversationDetail {
  const all = F.MESSAGES[id] ?? [];
  const messages: Message[] = [];
  plan.forEach((step, i) => {
    const m = all[i];
    if (!m || t < step.at) return;
    const p = step.until ? seg(t, step.at, step.until) : 1;
    messages.push(p >= 1 ? m : { ...m, content: upTo(m.content, p) });
  });
  const base = F.detail(id, messages);
  if (!files) return base;
  const shown = Math.round(seg(t, files.a, files.b) * base.files.length);
  return { ...base, files: base.files.slice(0, shown) };
}

// ---- the app's state at time t ----
export type Ui = {
  theme: "light" | "dark";
  workspace: Workspace;
  activeId: string | null;
  draft: string;
  settingsOpen: boolean;
  searchOpen: boolean;
  dashboardOpen: boolean;
  locked: boolean;
  reminders: F.Reminder[];
  settings: typeof F.SETTINGS;
  details: Record<string, ConversationDetail>;
};

const CHAT: Workspace = { kind: "chat" };
const GRAMMAR_ON_TYPING = { ...F.SETTINGS, grammar: { ...F.SETTINGS.grammar, delay_ms: 0 } };

export function uiAt(t: number): Ui {
  const ui: Ui = {
    theme: t < 14.4 || t >= 148.4 ? "dark" : "light",
    workspace: CHAT,
    activeId: F.C.sitrep,
    draft: "",
    settingsOpen: false,
    searchOpen: false,
    dashboardOpen: false,
    locked: false,
    reminders: [],
    settings: GRAMMAR_ON_TYPING,
    details: {},
  };
  // 3 · organized answers: type the question, then the answer streams in.
  if (inside(t, 14, 17.4)) {
    ui.activeId = null;
    ui.draft = upTo(F.SITREP_QUESTION, seg(t, 15.2, 17.0));
  }
  ui.details[F.C.sitrep] = chatAt(F.C.sitrep, t, [{ at: 17.4 }, { at: 17.8, until: 25.5 }]);
  if (inside(t, 32, 40) || inside(t, 140, 148)) ui.settingsOpen = true;
  // 5 · document mode
  if (inside(t, 40, 54)) ui.activeId = F.C.intel;
  ui.details[F.C.intel] = chatAt(F.C.intel, t, [{ at: 45.2 }, { at: 45.6, until: 48.6 }, { at: 50.2 }, { at: 50.8 }], { a: 40.6, b: 42.8 });
  if (inside(t, 54, 60)) ui.activeId = F.C.objectives;
  ui.details[F.C.objectives] = chatAt(F.C.objectives, t, [{ at: 54.2 }, { at: 54.5, until: 56 }, { at: 57.2 }, { at: 57.8 }]);
  // 6 · grammar: a sentence is typed in the message box.
  if (inside(t, 60, 70)) {
    ui.activeId = null;
    ui.draft = upTo(F.GRAMMAR_TEXT, seg(t, 60.6, 63.0));
  }
  // 8 · planner, 9 · documents, 10 · code folder
  if (inside(t, 84, 92)) ui.workspace = { kind: "project", projectId: F.SILVER };
  if (inside(t, 92, 98)) ui.workspace = { kind: "today" };
  if (inside(t, 94.6, 98)) ui.reminders = [F.REMINDER];
  if (inside(t, 98, 114)) ui.workspace = { kind: "documents" };
  if (inside(t, 114, 130)) ui.workspace = { kind: "project", projectId: F.PORTAL };
  // 11 · search and dashboard
  if (inside(t, 130, 135)) ui.searchOpen = true;
  if (inside(t, 135, 140)) ui.dashboardOpen = true;
  // 12 · locked
  if (inside(t, 150, 156.2)) ui.locked = true;
  if (t >= 156.2) ui.activeId = F.C.intel;
  return ui;
}

// ---- what to click and type at time t (each one: true when already so) ----
type Action = () => boolean;

const input = (placeholder: string) =>
  mainWindow()?.querySelector<HTMLInputElement>(`input[placeholder="${placeholder}"]`) ?? null;

export function actionsAt(t: number): Action[] {
  const list: Action[] = [];
  const noDialogs = !inside(t, 32, 40) && !inside(t, 70, 84) && !inside(t, 130, 148);
  if (noDialogs) list.push(closeDialogs);
  // A shown reminder stays until dismissed: close it once the planner chapter is over.
  if (t >= 98) {
    list.push(() => {
      const close = mainWindow()?.querySelector('ul[aria-label="Reminders"] button[aria-label="Dismiss"]');
      if (!close) return true;
      press(close);
      return false;
    });
  }
  // Answers start at their top while they stream, then the view moves down them.
  if (inside(t, 17.4, 21.5)) list.push(() => ensureScrolledTo("How do I write a clear", 20));
  if (inside(t, 21.5, 26.6)) list.push(() => ensureScrolledTo("Step-by-Step Explanation", 20));
  if (inside(t, 26.6, 32)) list.push(() => ensureScrolledTo("Key Takeaways", 20));
  if (inside(t, 32, 40)) list.push(() => ensureTab("Learning", dialog("Settings")));
  if (inside(t, 45.2, 50.2)) list.push(() => ensureScrolledTo("Summarize all files", 20));
  if (inside(t, 50.2, 54)) list.push(() => ensureScrolledTo("Extract tables", 20));
  if (inside(t, 66, 70)) {
    list.push(() => {
      const ask = findText("Better ways to say it", null, true);
      if (!ask || findText("Natural, like a native speaker")) return true;
      press(ask.closest("button") ?? ask);
      return false;
    });
  }
  if (inside(t, 70, 84)) {
    list.push(() => ensureProjectDialog("Operation Silver Harbor"));
    const tab = t < 74 ? "Instructions" : t < 79 ? "Memory" : "Role";
    list.push(() => ensureTab(tab, dialog("Project:")));
  }
  if (inside(t, 84, 92)) list.push(() => ensureTab(t < 88 ? "Notes" : "Tasks"));
  if (inside(t, 98, 114)) list.push(() => ensureTab(t < 105 ? "Letters" : "Templates"));
  if (inside(t, 114, 130)) {
    list.push(() => ensureTab("Folder"));
    list.push(() => ensureTab(t < 121.5 ? "Changes" : "Problems"));
  }
  if (inside(t, 130, 135)) {
    const words = upTo("Depot Bravo", seg(t, 130.6, 131.8));
    list.push(() => ensureValue(input("Words to find…"), words));
    // The search waits for a pause in typing (in real time): hold the frame until the hits show.
    if (words === "Depot Bravo") list.push(() => findText("Two objectives are still open", dialog("Search chats")) !== null);
  }
  if (inside(t, 151.4, 155.4)) {
    const pin = mainWindow()?.querySelector<HTMLInputElement>('input[type="password"]') ?? null;
    list.push(() => ensureValue(pin, "2468".slice(0, Math.round(seg(t, 151.6, 153.4) * 4))));
  }
  if (inside(t, 140, 148)) list.push(() => ensureTab(t < 144.5 ? "Model" : "Security", dialog("Settings")));
  return list;
}

// ---- camera: window point (px, py) at screen point (cx, cy), zoom s, tilt rx / ry ----
export type Cam = { t: number; px: number; py: number; s: number; rx?: number; ry?: number; cx?: number; cy?: number };
const FULL = { px: 720, py: 450, s: 1 };
const CHAT_COL = { px: 745, py: 430, s: 1.32 };
export const CAMERA: Cam[] = [
  { t: 0, px: 720, py: 450, s: 0.5, rx: 38, ry: 0, cy: 760 },
  { t: 6.4, px: 720, py: 450, s: 0.6, rx: 12, ry: -16, cy: 610 },
  { t: 13.4, px: 720, py: 450, s: 0.68, rx: 6, ry: -24, cx: 1000, cy: 430 },
  { t: 14.6, ...FULL },
  { t: 15.0, px: 745, py: 760, s: 1.5 },
  { t: 17.2, px: 745, py: 760, s: 1.5 },
  { t: 18.4, ...CHAT_COL, py: 360, s: 1.45 },
  { t: 25.5, ...CHAT_COL, py: 400, s: 1.45 },
  { t: 27.0, ...CHAT_COL, py: 500, s: 1.4 },
  { t: 31.0, ...CHAT_COL, py: 520, s: 1.36 },
  { t: 32.4, ...FULL, s: 1.0, cx: 640 },
  { t: 39.4, ...FULL, s: 1.04, cx: 640 },
  { t: 40.4, ...CHAT_COL, py: 640, s: 1.4 },
  { t: 44.6, ...CHAT_COL, py: 640, s: 1.42 },
  { t: 45.6, ...CHAT_COL, py: 360, s: 1.42 },
  { t: 53.8, ...CHAT_COL, py: 400, s: 1.4 },
  { t: 54.4, ...CHAT_COL, py: 360, s: 1.45 },
  { t: 59.6, ...CHAT_COL, py: 380, s: 1.45 },
  { t: 60.6, px: 800, py: 600, s: 1.2 },
  { t: 63.2, px: 900, py: 560, s: 1.25 },
  { t: 64.4, px: 1200, py: 400, s: 1.45, cx: 1585 },
  { t: 66.4, px: 1200, py: 420, s: 1.45, cx: 1585 },
  { t: 67.4, px: 1200, py: 528, s: 1.45, cx: 1585 },
  { t: 69.4, px: 1200, py: 532, s: 1.45, cx: 1585 },
  { t: 70.6, px: 720, py: 400, s: 1.45, cx: 900 },
  { t: 83.4, px: 720, py: 410, s: 1.5, cx: 900 },
  { t: 84.6, px: 720, py: 380, s: 1.34 },
  { t: 91.6, px: 720, py: 400, s: 1.34 },
  { t: 92.6, px: 720, py: 360, s: 1.34 },
  { t: 94.4, px: 740, py: 520, s: 1.34 },
  { t: 95.4, px: 1050, py: 700, s: 1.25, cx: 1390, cy: 790 },
  { t: 97.6, px: 1050, py: 700, s: 1.25, cx: 1390, cy: 790 },
  { t: 98.6, px: 720, py: 420, s: 1.34 },
  { t: 113.4, px: 720, py: 440, s: 1.35 },
  { t: 114.6, px: 720, py: 400, s: 1.34 },
  { t: 129.4, px: 720, py: 420, s: 1.35 },
  { t: 130.4, ...FULL, s: 1.3, cx: 820 },
  { t: 134.4, ...FULL, s: 1.3, cx: 820 },
  { t: 135.4, ...FULL, s: 1.0, cx: 940 },
  { t: 139.4, ...FULL, s: 1.02, cx: 940 },
  { t: 140.4, ...FULL, s: 1.2 },
  { t: 147.6, ...FULL, s: 1.24 },
  { t: 148.6, ...FULL, s: 1.0 },
  { t: 150.6, px: 720, py: 420, s: 2.0 },
  { t: 155.2, px: 720, py: 420, s: 2.1 },
  { t: 156.4, ...FULL, s: 1.0 },
  { t: 157.6, px: 720, py: 450, s: 0.58, rx: 8, ry: -22, cx: 760, cy: 690 },
  { t: 165, px: 720, py: 450, s: 0.62, rx: 6, ry: -18, cx: 760, cy: 690 },
];

// ---- highlight explainers ----
export type Highlight = {
  from: number;
  to: number;
  /** Text the ring goes around (its smallest element), or a CSS selector. */
  text?: string;
  selector?: string;
  /** Grow the ring to this ancestor of the text: e.g. "li", "article", "section". */
  grow?: string;
  /** Or grow it this many parents up. */
  up?: number;
  /** Look only inside the dialog with this title. */
  within?: string;
  pad?: number;
  side: "left" | "right" | "top" | "bottom";
  icon: string;
  label: string;
  title: string;
  line?: string;
  chips?: string[];
};

export const HIGHLIGHTS: Highlight[] = [
  { from: 19.2, to: 23.2, text: "Quick Answer", pad: 14, side: "right", icon: "list", label: "Teaching answers", title: "The short answer first", line: "Then an outline and the steps, in plain words.", chips: ["Quick Answer", "Outline", "Steps"] },
  { from: 23.6, to: 26.8, text: "Real-Life Example", pad: 14, side: "right", icon: "sparkles", label: "Real-life example", title: "Hard ideas made simple", line: "Every answer ends with an example you can picture." },
  { from: 27.6, to: 31.4, text: "Explain simpler", up: 1, pad: 10, side: "right", icon: "wand", label: "Answer tools", title: "One click to change it", line: "Simpler, clearer, copied, or saved as Word.", chips: ["Word", "Explain simpler", "Ask next"] },
  { from: 34.0, to: 38.8, selector: '[role="dialog"] [role="tabpanel"][data-state="active"]', pad: 0, side: "right", icon: "sliders", label: "Your style", title: "Answers your way", line: "Pick the level, the example theme, length and format.", chips: ["Simple", "Standard", "Expert"] },
  { from: 42.2, to: 45.0, text: "5 files · 4 ready", up: 1, pad: 10, side: "right", icon: "files", label: "Document mode", title: "Many files in one chat", line: "Word, PDF, Excel, PowerPoint, text and pictures.", chips: ["DOCX", "PDF", "XLSX", "TXT"] },
  { from: 48.8, to: 50.6, text: "intsum-0412.docx p. 1", up: 1, pad: 8, side: "right", icon: "book", label: "Sources", title: "Every answer shows where", line: "The file and page it came from." },
  { from: 58.2, to: 59.8, text: F.NOT_IN_DOCUMENT, pad: 12, side: "right", icon: "shield", label: "Grounded", title: "Only from your files", line: "If it isn't there, it says so. No guessing." },
  { from: 63.6, to: 66.4, text: "One briefing, so use", up: 1, pad: 8, side: "left", icon: "spell", label: "Grammar", title: "Live English check", line: "Each fix comes with the reason." },
  { from: 66.8, to: 69.6, text: "Natural, like a native speaker", grow: "ul", pad: 8, side: "left", icon: "pen", label: "Rewrites", title: "Better ways to say it", chips: ["Fluent", "Standard", "Professional"] },
  { from: 71.4, to: 73.8, selector: '[role="dialog"] textarea', pad: 8, side: "right", icon: "folder", label: "Projects", title: "Instructions for the whole folder", line: "Every chat in the project follows them." },
  { from: 75.0, to: 78.8, selector: '[role="dialog"] [role="tabpanel"][data-state="active"]', pad: 0, side: "right", icon: "pin", label: "Project memory", title: "The project remembers", line: "Facts from one chat help every chat in the folder." },
  { from: 79.8, to: 83.2, selector: '[role="dialog"] [role="tabpanel"][data-state="active"]', pad: 0, side: "right", icon: "user", label: "Roles", title: "A role for each kind of work", chips: ["Tutor", "Reader", "Writer", "Reviewer"] },
  { from: 85.2, to: 87.8, text: "Briefing points", grow: "article", pad: 8, side: "right", icon: "notebook", label: "Notes", title: "Notes for each project", line: "Written in Markdown, checked for grammar." },
  { from: 88.6, to: 91.6, text: "Submit the April accomplishment report", grow: "li", pad: 8, side: "right", icon: "check", label: "Tasks", title: "Tasks with due dates", line: "Reminders, and repeats every day or week." },
  { from: 92.8, to: 94.4, text: "Overdue", grow: "section", pad: 10, side: "right", icon: "calendar", label: "Today", title: "One list for today", line: "Overdue, due today and coming reminders." },
  { from: 95.2, to: 97.8, text: "Reminder · Tue", up: 2, pad: 8, side: "left", icon: "bell", label: "Reminders", title: "Reminded on time", line: "Missed ones show the next time you start." },
  { from: 100.0, to: 104.6, selector: ".ProseMirror, [contenteditable='true']", pad: 10, side: "right", icon: "file", label: "Letters", title: "Write letters and reports", line: "Then save them as Word or PDF.", chips: ["Word", "PDF"] },
  { from: 106.4, to: 113.0, text: "Fill with the Writer", grow: "section", pad: 10, side: "right", icon: "layout", label: "Templates", title: "Your own Word templates", line: "Fill the fields; the format stays yours.", chips: ["{{Period}}", "{{Unit}}", "{{Prepared by}}"] },
  { from: 116.2, to: 121.0, text: "@@ -39,4 +39,4 @@", up: 1, pad: 8, side: "right", icon: "diff", label: "Code changes", title: "You approve every change", line: "Nothing is written until you say so." },
  { from: 122.6, to: 129.0, text: "problems found", grow: "div", pad: 10, side: "right", icon: "scan", label: "Code and security scan", title: "Checks your code, offline", line: "Secrets are never shown to the AI.", chips: ["Bandit", "Semgrep", "gitleaks", "OSV-Scanner"] },
  { from: 132.0, to: 134.8, text: "Two objectives are still open", within: "Search chats", up: 1, pad: 8, side: "right", icon: "search", label: "Search", title: "Find anything you asked", line: "Across every chat, in a second." },
  { from: 136.2, to: 139.6, selector: '[role="dialog"]', pad: 0, side: "right", icon: "gauge", label: "Dashboard", title: "See what runs", line: "Models, memory, disk and questions per day." },
  { from: 141.6, to: 144.4, text: "Allow Claude models", grow: "div", pad: 12, side: "right", icon: "lock", label: "Private by default", title: "Nothing goes online", line: "Cloud models only if you turn them on." },
  { from: 145.4, to: 147.8, text: "encrypt", grow: "p", pad: 10, side: "right", icon: "key", label: "PIN lock", title: "Locked with your PIN", line: "Chat titles and messages are encrypted on this computer." },
];

// ---- full-screen moments ----
export type Card = { from: number; to: number; kicker: string; title: string; icon: string };
export const CARDS: Card[] = [
  { from: 13.6, to: 15.0, kicker: "Chat", title: "Ask anything", icon: "chat" },
  { from: 39.6, to: 41.0, kicker: "Document mode", title: "Answers from your files", icon: "files" },
  { from: 59.8, to: 61.0, kicker: "Grammar", title: "Write it right", icon: "spell" },
  { from: 69.8, to: 71.0, kicker: "Projects", title: "Work in projects", icon: "folder" },
  { from: 83.6, to: 84.9, kicker: "Planner", title: "Never miss a deadline", icon: "calendar" },
  { from: 97.8, to: 99.0, kicker: "Documents", title: "Letters and reports", icon: "file" },
  { from: 113.6, to: 114.9, kicker: "Code folder", title: "Check your web system", icon: "scan" },
  { from: 129.6, to: 130.8, kicker: "Search and dashboard", title: "Everything in one place", icon: "search" },
  { from: 139.6, to: 140.8, kicker: "Privacy", title: "Yours alone", icon: "lock" },
];
