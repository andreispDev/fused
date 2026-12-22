// Grammar, documents, settings and the dashboard.
import type { Letter, SettingsUpdate, UserSettings } from "@/shared/types/api";
import {
  checkSample,
  GRAMMAR_HELP,
  reasonsFor,
  rewritesFor,
} from "../data/grammar";
import { LETTERS, TEMPLATE_VALUES } from "../data/documents";
import { NOTES } from "../data/projects";
import { SYSTEM, USAGE } from "../data/system";
import { newId } from "../data/time";
import { db } from "../db";
import { DemoError, off, route, wait } from "../router";
import { patched } from "./projects";

const GRAMMAR_MS = 500;
const REASONS_MS = 900;
const WRITER_MS = 900;

const lettersOnly = (text: string) =>
  text.replace(/<[^>]*>|[^a-z]/gi, "").toLowerCase();
/** The sample letters and notes have no mistakes; the pane checks them when they are opened. */
const isOwnText = (text: string) =>
  [...LETTERS.map((l) => l.html), ...NOTES.map((n) => n.body)].some(
    (own) => lettersOnly(own) === lettersOnly(text),
  );
const noIssues = (corrected: string) => ({
  enabled: true,
  language: "en",
  corrected,
  issues: [],
});

const GRAMMAR_ROUTES = [
  route("POST", "/grammar/check", async ({ body }) => {
    await wait(GRAMMAR_MS);
    const { text } = body as { text: string };
    const check = isOwnText(text) ? noIssues(text) : checkSample(text);
    if (!check) throw new DemoError(GRAMMAR_HELP);
    return check;
  }),
  route("POST", "/grammar/explain", async ({ body }) => {
    await wait(REASONS_MS);
    const { changes } = body as {
      changes: { original: string; suggestion: string }[];
    };
    return { reasons: reasonsFor(changes) };
  }),
  route("POST", "/grammar/rewrite", async ({ body }) => {
    await wait(WRITER_MS);
    return rewritesFor((body as { text: string }).text);
  }),
  route("POST", "/explain", () => ({
    explanation:
      "The installed app explains the words you highlight here, in one or two plain sentences. The demo has no AI, so it can't.",
  })),
];

const EXPORT_OFF = "Making Word and Excel files is turned off in the demo.";
const DOCUMENT_ROUTES = [
  route("GET", "/letters", () => db.letters),
  route("POST", "/letters", () => {
    const now = new Date().toISOString();
    const letter: Letter = {
      id: newId(),
      title: "",
      html: "",
      created_at: now,
      updated_at: now,
    };
    db.letters = [letter, ...db.letters];
    return letter;
  }),
  route("PATCH", "/letters/:id", ({ params: [id = ""], body }) => {
    const { items, changed } = patched(db.letters, id, body as Partial<Letter>);
    db.letters = items;
    return changed;
  }),
  route("DELETE", "/letters/:id", ({ params: [id] }) => {
    db.letters = db.letters.filter((l) => l.id !== id);
  }),
  route("GET", "/templates", () => db.templates),
  route("GET", "/templates/:id/text", () => ({
    paragraphs: Object.keys(TEMPLATE_VALUES).map(
      (field) => `${field}: {{${field}}}`,
    ),
  })),
  route("POST", "/templates/:id/suggest", async () => {
    await wait(WRITER_MS);
    return { values: TEMPLATE_VALUES };
  }),
  route("POST", "/templates/:id/fill", off(EXPORT_OFF)),
  route("POST", "/export/word", off(EXPORT_OFF)),
  route("POST", "/export/excel", off(EXPORT_OFF)),
];

function saveSettings(update: SettingsUpdate): UserSettings {
  const groups = Object.keys(db.settings) as (keyof UserSettings)[];
  const merged = groups.map((group) => [
    group,
    { ...db.settings[group], ...update[group] },
  ]);
  db.settings = Object.fromEntries(merged) as UserSettings;
  return db.settings;
}

const APP_ROUTES = [
  route("GET", "/health", () => ({ ok: true, ollama: true, desktop: false })),
  route("GET", "/lock", () => ({ enabled: false, locked: false })),
  route("POST", "/lock/enable", off("The PIN lock is turned off in the demo.")),
  route("GET", "/settings", () => db.settings),
  route("PUT", "/settings", ({ body }) => {
    const update = body as SettingsUpdate;
    if (update.model?.cloud_models)
      throw new DemoError("Claude models are turned off in the demo.");
    return saveSettings(update);
  }),
  route("GET", "/models", () => ({
    models: ["qwen3:4b-instruct", "gemma3:4b"],
    cloud_error: null,
  })),
  route("GET", "/cloud-key", () => ({ saved: false, ending: null })),
  route("GET", "/roles", () => db.roles),
  route("GET", "/memory", () => ({ facts: db.aboutMe })),
  route("DELETE", "/memory", () => {
    db.aboutMe = [];
  }),
  route("DELETE", "/memory/:id", ({ params: [index] }) => {
    db.aboutMe = db.aboutMe.filter((_, i) => i !== Number(index));
  }),
  route("GET", "/dashboard/usage", () => USAGE),
  route("GET", "/dashboard/system", () => SYSTEM),
];

export const TOOL_ROUTES = [
  ...GRAMMAR_ROUTES,
  ...DOCUMENT_ROUTES,
  ...APP_ROUTES,
];
