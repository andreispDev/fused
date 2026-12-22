// A fake /api for the film: the app's real hooks fetch from it and get the sample data at once.
// Installed by replacing window.fetch, so no app code changes. Nothing leaves the machine.
import * as F from "./fixtures";

/** What the film changes over time; the director sets it, and refetches see the same. */
export const live = {
  locked: false,
  reminders: [] as F.Reminder[],
  settings: F.SETTINGS,
  details: {} as Record<string, F.Detail>,
};

export type Route = [method: string, pattern: RegExp, answer: (match: RegExpMatchArray, body: unknown) => unknown];

const id = "([^/?]+)";
const ROUTES: Route[] = [
  ["GET", /^\/health$/, () => ({ ok: true, ollama: true, desktop: false })],
  ["GET", /^\/lock$/, () => ({ enabled: true, locked: live.locked })],
  ["GET", /^\/settings$/, () => live.settings],
  ["GET", /^\/models$/, () => ({ models: ["qwen3:4b-instruct", "llama3.2:3b", "gemma3:4b"], cloud_error: null })],
  ["GET", /^\/cloud-key$/, () => ({ saved: false, ending: null })],
  ["GET", /^\/memory$/, () => F.USER_MEMORY],
  ["GET", /^\/roles$/, () => F.ROLES],
  ["GET", /^\/conversations$/, () => F.CONVERSATIONS],
  ["GET", new RegExp(`^/conversations/${id}/files$`), (m) => (live.details[m[1]!] ?? F.detail(m[1]!)).files],
  ["GET", new RegExp(`^/conversations/${id}$`), (m) => live.details[m[1]!] ?? F.detail(m[1]!)],
  ["GET", new RegExp(`^/files/${id}$`), (m) => Object.values(F.CHAT_FILES).flat().find((f) => f.id === m[1])],
  ["GET", /^\/folders$/, () => F.FOLDERS],
  ["GET", new RegExp(`^/folders/${id}/memory$`), (m) => F.FACTS[m[1]!] ?? []],
  ["GET", new RegExp(`^/folders/${id}/notes$`), (m) => F.NOTES[m[1]!] ?? []],
  ["GET", new RegExp(`^/folders/${id}/tasks$`), (m) => F.TASKS[m[1]!] ?? []],
  ["GET", new RegExp(`^/folders/${id}/files$`), (m) => F.PROJECT_FILES[m[1]!] ?? []],
  ["GET", new RegExp(`^/folders/${id}/workspace$`), (m) => (m[1] === F.PORTAL ? F.LINKED : null)],
  ["GET", new RegExp(`^/folders/${id}/workspace/files$`), (m) => (m[1] === F.PORTAL ? F.FOLDER_FILES : [])],
  ["GET", new RegExp(`^/folders/${id}/changes$`), (m) => (m[1] === F.PORTAL ? F.CHANGES : [])],
  ["GET", new RegExp(`^/folders/${id}/scans/latest$`), (m) => (m[1] === F.PORTAL ? F.SCAN : null)],
  ["GET", /^\/scanners$/, () => F.SCANNERS],
  ["GET", /^\/today/, () => F.TODAY],
  ["GET", /^\/reminders\/due$/, () => live.reminders],
  ["GET", /^\/letters$/, () => F.LETTERS],
  ["GET", /^\/templates$/, () => F.TEMPLATES],
  ["GET", new RegExp(`^/templates/${id}/text$`), () => ({ paragraphs: F.TEMPLATE_TEXT })],
  ["GET", /^\/search/, () => F.SEARCH],
  ["GET", /^\/dashboard\/usage$/, () => F.USAGE],
  ["GET", /^\/dashboard\/system$/, () => F.SYSTEM],
  ["POST", /^\/grammar\/check$/, (_m, body) => grammarFor((body as { text?: string })?.text ?? "")],
  ["POST", /^\/grammar\/rewrite$/, () => F.REWRITES],
  ["POST", /^\/chat\/follow-ups$/, () => ({ questions: ["What is a 24-hour clock time?", "Can you show a full sample report?", "How short should each line be?"] })],
];

/** Another film's own sample data: these routes answer before the ones above. */
let extraRoutes: Route[] = [];
export const setExtraRoutes = (routes: Route[]) => {
  extraRoutes = routes;
};

/** The film checks one sentence; text typed on the way there has no mistakes yet. */
const grammarFor = (text: string) =>
  text === F.GRAMMAR_TEXT ? F.GRAMMAR : { enabled: true, language: "en", corrected: text, issues: [] };

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body ?? null), { status, headers: { "Content-Type": "application/json" } });

/** Answers one /api request from the sample data (404 for anything the film doesn't need). */
function answer(method: string, path: string, body: unknown): Response {
  for (const [m, pattern, handler] of [...extraRoutes, ...ROUTES]) {
    const match = path.match(pattern);
    if (m === method && match) return json(200, handler(match, body));
  }
  // Saves and "shown" marks just succeed: the film never changes its data that way.
  if (method !== "GET") return json(200, null);
  return json(404, { error: "not_in_film", message: `${method} ${path}` });
}

/** The app's API areas. Remotion Studio has its own /api calls, which must pass through. */
const APP_AREAS = /^\/(health|lock|settings|models|cloud-key|memory|roles|conversations|files|folders|today|reminders|letters|templates|search|dashboard|grammar|chat|explain|notes|tasks|changes|findings|scanners)(\/|\?|$)/;

/** Replaces fetch for the app's /api paths; other URLs (fonts, Remotion) go through untouched. */
export function installFakeBackend(): void {
  const w = window as unknown as { __filmFetch?: boolean };
  if (w.__filmFetch) return;
  w.__filmFetch = true;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const parsed = new URL(url, window.location.href);
    if (!parsed.pathname.startsWith("/api/")) return realFetch(input, init);
    const path = parsed.pathname.slice(4) + parsed.search;
    if (!APP_AREAS.test(path)) return realFetch(input, init);
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null;
    return answer((init?.method ?? "GET").toUpperCase(), path, body);
  };
}

/** Freezes the clock at the film's "now", so dates, "overdue" and "in 2 hours" never change. */
export function freezeClock(): void {
  const w = window as unknown as { __filmClock?: boolean };
  if (w.__filmClock) return;
  w.__filmClock = true;
  const RealDate = Date;
  class FilmDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(F.FILM_NOW);
      else super(...(args as [number]));
    }
    static now() {
      return F.FILM_NOW;
    }
  }
  window.Date = FilmDate as DateConstructor;
}
