// The film's sample data: what the fake backend answers. Every name, unit, place and number is
// fictional. Shapes come from the app's own API types, so the real screens render them as-is.
import type {
  ChangeSet,
  Conversation,
  ConversationDetail,
  DocTemplate,
  FileInfo,
  Folder,
  FolderFile,
  GrammarCheck,
  Letter,
  LinkedFolder,
  MemoryFact,
  Message,
  Note,
  Reminder,
  Role,
  Scan,
  Scanners,
  SearchResponse,
  SystemStatus,
  Task,
  Today,
  UsageStats,
  UserSettings,
} from "@/shared/types/api";

export type { Reminder } from "@/shared/types/api";
export type Detail = ConversationDetail;

/** The film's "now": 28 April 2026, 9:00 local time. */
export const FILM_NOW = new Date(2026, 3, 28, 9, 0, 0).getTime();
const at = (day: number, hour = 9, min = 0) => new Date(2026, 3, day, hour, min).toISOString();

export const SETTINGS: UserSettings = {
  learning: { level: "simple", theme: "auto", custom_theme: "", length: "medium", answer_format: "auto", always_scenario: true, outline: true, quiz: true, glossary: false, answer_language: "auto", follow_ups: true, explain_simpler: true, emoji_headers: false },
  model: { chat_model: "qwen3:4b-instruct", cloud_models: false, grammar_model: "", embedding_model: "nomic-embed-text", vision_model: "qwen2.5vl:3b", general_temperature: 0.6, doc_temperature: 0.1, memory_messages: 12, remember_me: true, num_ctx: 4096, keep_alive: "30m", stream: true },
  document: { threshold: 0.45, top_k: 5, summary_style: "detailed", chunk_size: 800, show_sources: true, analogies: true, auto_delete_days: 0, max_chat_files_mb: 200 },
  grammar: { enabled: true, delay_ms: 600, strictness: "basic", english_variant: "us", check_mode: "typing", tone: "off", explain: true, check_answers: false, dictionary: [] },
  appearance: { font_size: "medium", reading_font: "default", line_spacing: "relaxed", grammar_pane: "right", read_aloud: false },
};

// ---- folders (projects) ----
export const SILVER = "f-silver";
export const PORTAL = "f-portal";
export const FOLDERS: Folder[] = [
  { id: SILVER, name: "Operation Silver Harbor", created_at: at(1), instructions: "Answer as the operations section. Use the unit's report format and plain words.", default_role_id: "reader" },
  { id: PORTAL, name: "Logistics portal", created_at: at(3), instructions: "This folder holds the code of the logistics request website.", default_role_id: "reviewer" },
];

export const ROLES: Role[] = [
  { id: "tutor", name: "Tutor", base: "tutor", instructions: "", answer_format: null, built_in: true },
  { id: "reader", name: "Reader", base: "reader", instructions: "", answer_format: null, built_in: true },
  { id: "writer", name: "Writer", base: "writer", instructions: "", answer_format: null, built_in: true },
  { id: "reviewer", name: "Reviewer", base: "reviewer", instructions: "", answer_format: null, built_in: true },
];

// ---- conversations ----
export const C = {
  sitrep: "c-sitrep",
  intel: "c-intel",
  objectives: "c-objectives",
  letter: "c-letter",
  budget: "c-budget",
  study: "c-study",
  brief: "c-brief",
} as const;

const conv = (id: string, title: string, day: number, extra: Partial<Conversation> = {}): Conversation => ({
  id, title, pinned: false, folder_id: null, role_id: null, created_at: at(day, 8), updated_at: at(day, 10), ...extra,
});

export const CONVERSATIONS: Conversation[] = [
  conv(C.objectives, "Open objectives", 27, { pinned: true, folder_id: SILVER, role_id: "reader" }),
  conv(C.sitrep, "Writing a situation report", 28),
  conv(C.intel, "Intel – April", 27, { folder_id: SILVER, role_id: "reader" }),
  conv(C.letter, "Equipment request letter", 26, { folder_id: SILVER, role_id: "writer" }),
  conv(C.brief, "Threat brief notes", 25, { folder_id: SILVER }),
  conv(C.budget, "Monthly budget plan", 24),
  conv(C.study, "Study plan for the promotion exam", 22),
];

// ---- files ----
const file = (id: string, name: string, pages: number, chunks: number, status: FileInfo["status"] = "ready"): FileInfo => ({
  id, original_name: name, mime: "application/octet-stream", size_bytes: 180_000 + pages * 41_000, page_count: pages, chunk_count: chunks, status, error_msg: null, created_at: at(27, 8),
});
export const INTEL_FILES: FileInfo[] = [
  file("fl-intsum", "intsum-0412.docx", 4, 6),
  file("fl-spot", "spot-report-17.pdf", 2, 3),
  file("fl-imagery", "imagery-log.xlsx", 1, 2),
  file("fl-notes", "source-notes.txt", 1, 1),
  file("fl-threat", "threat-brief-04.pdf", 0, 0, "indexing"),
];
export const OBJECTIVE_FILES: FileInfo[] = [file("fl-opord", "opord-silver-harbor.pdf", 9, 14), INTEL_FILES[0]!];

// ---- messages ----
let msgN = 0;
const msg = (role: Message["role"], content: string, extra: Partial<Message> = {}): Message => ({
  id: `m-${++msgN}`, role, content, mode: "general", created_at: at(28, 9, msgN), sources: [], ...extra,
});

export const SITREP_QUESTION = "How do I write a clear situation report?";
export const SITREP_ANSWER = `## Quick Answer
Say **what happened, where, when, and what you need**, in that order. Keep each point to one short sentence.

## Outline
1. What happened
2. Where and when
3. What was done
4. What is needed next

## Step-by-Step Explanation
1. **Start with the event.** One sentence: "A supply truck broke down on Route 3 at 0640."
2. **Give the place and time.** Use the grid or landmark your unit uses, and the 24-hour clock.
3. **Say what was done.** "The crew moved the load to a second truck."
4. **End with the need.** "Request one mechanic by 1200."

## Real-Life Example
Think of calling a friend after a flat tyre: you say where you are, what broke, and what help to bring. A situation report is that call, written down.

## Key Takeaways
- Event first, request last.
- One idea per sentence.
- Times in 24-hour format.`;

export const INTEL_SUMMARY = `## Summary
Five reports from **8–14 April**. Vehicle movement near Depot Bravo rose on three nights, and two sources report a supply route through Sector 7. The threat brief rates the route as **medium risk**.

## Key points
- Night loading at Depot Bravo on 11 April.
- 14 trucks confirmed on the route by Patrol Echo-2.
- Next report is due on 30 April.`;

export const INTEL_TABLE = `One table, from **imagery-log.xlsx**:

| Date | Sector | Activity | Source |
|---|---|---|---|
| 9 Apr | Sector 7 | Vehicle movement, 6 trucks | Imagery |
| 11 Apr | Depot Bravo | Night loading | Patrol Echo-2 |
| 13 Apr | Sector 7 | Vehicle movement, 8 trucks | Imagery |`;

const src = (file_id: string, file_name: string, page: number, snippet: string, score = 0.82) => ({
  page, chunk_index: page, score, snippet, file_id, file_name, line: null,
});

export const OBJECTIVES_ANSWER = `Two objectives are still open: **Objective B** (Depot Bravo) and **Objective D** (Sector 7). Capt. R. Santos is assigned to both, until 20 April.`;
export const NOT_IN_DOCUMENT = "This information is not in the document.";

export const MESSAGES: Record<string, Message[]> = {
  [C.sitrep]: [msg("user", SITREP_QUESTION), msg("assistant", SITREP_ANSWER)],
  [C.intel]: [
    msg("user", "Summarize all files", { mode: "document" }),
    msg("assistant", INTEL_SUMMARY, { mode: "document", sources: [src("fl-intsum", "intsum-0412.docx", 1, "Vehicle movement near Depot Bravo rose on three nights."), src("fl-spot", "spot-report-17.pdf", 2, "Two sources report a supply route through Sector 7.")] }),
    msg("user", "Extract tables", { mode: "document" }),
    msg("assistant", INTEL_TABLE, { mode: "document", sources: [src("fl-imagery", "imagery-log.xlsx", 1, "9 Apr · Sector 7 · Vehicle movement, 6 trucks")] }),
  ],
  [C.objectives]: [
    msg("user", "Which objectives are still open, and who is assigned?", { mode: "document" }),
    msg("assistant", OBJECTIVES_ANSWER, { mode: "document", sources: [src("fl-opord", "opord-silver-harbor.pdf", 4, "Objective B (Depot Bravo) and Objective D (Sector 7) remain open."), src("fl-intsum", "intsum-0412.docx", 2, "Capt. R. Santos will keep watch on Objective B until 20 April.")] }),
    msg("user", "What is the current enemy strength?", { mode: "document" }),
    msg("assistant", NOT_IN_DOCUMENT, { mode: "document" }),
  ],
  [C.letter]: [],
  [C.brief]: [],
  [C.budget]: [],
  [C.study]: [],
};

export const CHAT_FILES: Record<string, FileInfo[]> = {
  [C.intel]: INTEL_FILES,
  [C.objectives]: OBJECTIVE_FILES,
};

export function detail(id: string, messages = MESSAGES[id] ?? []): ConversationDetail {
  const base = CONVERSATIONS.find((c) => c.id === id) ?? conv(id, "New chat", 28);
  return { ...base, messages, files: CHAT_FILES[id] ?? [] };
}

// ---- grammar ----
export const GRAMMAR_TEXT = "The briefing were conduct on 22 April, and all section was present.";
export const GRAMMAR: GrammarCheck = {
  enabled: true,
  language: "en",
  corrected: "The briefing was conducted on 22 April, and every section was present.",
  issues: [
    { original: "were conduct", suggestion: "was conducted", reason: "One briefing, so use 'was', and 'conducted' for something that was done.", start: GRAMMAR_TEXT.indexOf("were conduct"), end: GRAMMAR_TEXT.indexOf("were conduct") + 12 },
    { original: "all section", suggestion: "every section", reason: "Use 'every' with one section, or say 'all sections'.", start: GRAMMAR_TEXT.indexOf("all section"), end: GRAMMAR_TEXT.indexOf("all section") + 11 },
  ],
};
export const REWRITES = {
  enabled: true,
  rewrites: [
    { style: "fluent" as const, text: "We held the briefing on 22 April, and every section came." },
    { style: "standard" as const, text: "The briefing was conducted on 22 April, and every section was present." },
    { style: "professional" as const, text: "The briefing was conducted on 22 April with all sections in attendance." },
  ],
};

// ---- projects ----
const fact = (id: string, text: string, pinned = true): MemoryFact => ({ id, text, pinned, source_conversation_id: null, created_at: at(20) });
export const FACTS: Record<string, MemoryFact[]> = {
  [SILVER]: [
    fact("mf1", "Capt. R. Santos is the operations officer."),
    fact("mf2", "Reports are due on the 30th of each month."),
    fact("mf3", "Col. A. Navarro approves request letters."),
    fact("mf4", "Objective B is Depot Bravo.", false),
  ],
  [PORTAL]: [fact("mf5", "The website is written in Python (Flask).")],
};
export const PROJECT_FILES: Record<string, FileInfo[]> = {
  [SILVER]: [file("pf1", "unit-report-format.docx", 2, 3), file("pf2", "sop-communications.pdf", 12, 20)],
  [PORTAL]: [],
};

const note = (id: string, project_id: string, title: string, body: string, day: number): Note => ({ id, project_id, title, body, created_at: at(day), updated_at: at(day, 11) });
export const NOTES: Record<string, Note[]> = {
  [SILVER]: [
    note("n1", SILVER, "Briefing points – 29 April", "## Briefing points\n- Route through Sector 7: medium risk\n- Depot Bravo: night loading on 11 April\n- **Ask:** two more patrols for the week", 27),
    note("n2", SILVER, "Patrol schedule", "- Echo-2: nights, 27–30 April\n- Delta-1: days, 28 April–2 May", 25),
  ],
  [PORTAL]: [],
};
const task = (id: string, title: string, extra: Partial<Task> = {}): Task => ({
  id, project_id: SILVER, title, done: false, due_date: null, remind_at: null, repeat: "none", reminded: false, reminder_missed: false, created_at: at(20), ...extra,
});
export const TASKS: Record<string, Task[]> = {
  [SILVER]: [
    task("t1", "Submit the April accomplishment report", { due_date: "2026-04-30", remind_at: at(30, 9) }),
    task("t2", "Send the equipment request letter", { due_date: "2026-04-28", remind_at: at(28, 13) }),
    task("t3", "Update the patrol schedule", { due_date: "2026-04-27" }),
    task("t4", "Brief the commander", { due_date: "2026-04-29", repeat: "weekly", remind_at: at(29, 8) }),
    task("t5", "Collect spot reports", { done: true, due_date: "2026-04-25" }),
  ],
  [PORTAL]: [],
};
export const TODAY: Today = {
  overdue: [TASKS[SILVER]![2]!],
  due_today: [TASKS[SILVER]![1]!],
  upcoming_reminders: [TASKS[SILVER]![3]!, TASKS[SILVER]![0]!],
  missed_reminders: [],
};
export const REMINDER: Reminder = { task_id: "t2", project_id: SILVER, title: "Send the equipment request letter", remind_at: at(28, 9), missed: false };

// ---- documents ----
export const LETTER_HTML = `<p>18 April 2026</p><p>Col. A. Navarro<br>Commanding Officer</p><p><strong>Subject:</strong> Request for additional equipment</p><p>Sir: The Operations Section respectfully requests the issue of <strong>four rugged laptops</strong> to support Operation SILVER HARBOR. The current laptops are six years old and can no longer run the mapping software.</p><p>Very respectfully,</p><p>Lt. M. Reyes<br>Operations Section</p>`;
export const LETTERS: Letter[] = [
  { id: "l1", title: "Equipment request letter", html: LETTER_HTML, created_at: at(18), updated_at: at(27) },
  { id: "l2", title: "Letter of appreciation – Patrol Echo-2", html: "<p>…</p>", created_at: at(15), updated_at: at(16) },
];
export const TEMPLATES: DocTemplate[] = [
  { id: "tp1", name: "Monthly accomplishment report", fields: ["Period", "Unit", "Accomplishments", "Prepared by"], created_at: at(2) },
  { id: "tp2", name: "Request letter", fields: ["Date", "Addressee", "Subject", "Request", "Signed by"], created_at: at(2) },
];
export const TEMPLATE_TEXT = [
  "JOINT OPERATIONS RECORDS OFFICE",
  "Monthly Accomplishment Report",
  "Period: {{Period}}",
  "Unit: {{Unit}}",
  "{{Accomplishments}}",
  "Prepared by: {{Prepared by}}",
];

// ---- code folder (Logistics portal) ----
export const LINKED: LinkedFolder = { path: "D:\\Projects\\logistics-portal", linked_at: at(20), indexed_at: at(28, 8), skipped: 3, total: 42, ready: 42, failed: 0 };
const ff = (path: string, kb: number, editable = true): FolderFile => ({ id: `ff-${path}`, path, size_bytes: kb * 1024, status: "ready", editable, error_msg: null });
export const FOLDER_FILES: FolderFile[] = [
  ff("app.py", 6), ff("config/settings.py", 2), ff("portal/requests.py", 9), ff("portal/inventory.py", 7), ff("portal/templates/request.html", 4), ff("requirements.txt", 1), ff("docs/user-guide.pdf", 380, false),
];
export const CHANGES: ChangeSet[] = [
  {
    id: "cs1",
    request: "Fix the database query that is built from typed text",
    summary: "Passes the unit name to the database as a value, so typed text can't change the query.",
    created_at: at(28, 8, 40),
    changes: [{
      id: "ch1", path: "portal/requests.py", status: "proposed", added: 1, removed: 1,
      diff: ["@@ -39,4 +39,4 @@", " def requests_for(unit):", "     cur = db.cursor()", "-    cur.execute(f\"SELECT * FROM requests WHERE unit = '{unit}'\")", "+    cur.execute(\"SELECT * FROM requests WHERE unit = ?\", (unit,))", "     return cur.fetchall()"],
    }],
  },
];
export const SCANNERS: Scanners = {
  can_download: false,
  scanners: [
    { name: "Bandit", purpose: "Python security problems", ready: true, missing: null },
    { name: "Semgrep", purpose: "Code patterns that often cause bugs", ready: true, missing: null },
    { name: "gitleaks", purpose: "Passwords and keys written in files", ready: true, missing: null },
    { name: "OSV-Scanner", purpose: "Libraries with known vulnerabilities", ready: true, missing: null },
  ],
};
export const SCAN: Scan = {
  id: "sc1", started_at: at(28, 8, 30), status: "done", scanners: ["bandit", "semgrep", "gitleaks", "osv-scanner"], notes: [],
  counts: { high: 1, medium: 1, low: 1 },
  findings: [
    { id: "fd1", scanner: "gitleaks", rule: "generic-api-key", severity: "high", path: "config/settings.py", line: 18, title: "A secret is written in the file (generic-api-key)", detail: "", fix_hint: "Move it to a file that is never shared.", explanation: "A password-like key is saved inside the code. Anyone who gets a copy of the folder can use it. Move it to a file that is never shared, and make a new key.", can_fix: false },
    { id: "fd2", scanner: "bandit", rule: "B608", severity: "medium", path: "portal/requests.py", line: 41, title: "A database query is built from typed text", detail: "", fix_hint: "Pass the value separately.", explanation: "The query is made by pasting in what someone typed. A crafted unit name could read or change other records. Passing the value separately keeps typed text as plain text.", can_fix: true },
    { id: "fd3", scanner: "osv-scanner", rule: "GHSA-j8r2-6x86-q33q", severity: "low", path: "requirements.txt", line: 3, title: "requests 2.25.0 has 2 known vulnerabilities", detail: "", fix_hint: "Update to 2.32.0 or newer.", explanation: "This library version has two published problems. Updating it removes them.", can_fix: true },
  ],
};

// ---- search and dashboard ----
export const SEARCH: SearchResponse = {
  has_more: false,
  hits: [
    { conversation_id: C.objectives, conversation_title: "Open objectives", message_id: "m-6", role: "assistant", snippet: "Two objectives are still open: Objective B (Depot Bravo) and Objective D…", created_at: at(27) },
    { conversation_id: C.intel, conversation_title: "Intel – April", message_id: "m-4", role: "assistant", snippet: "Night loading at Depot Bravo on 11 April.", created_at: at(27) },
    { conversation_id: C.brief, conversation_title: "Threat brief notes", message_id: "m-x", role: "user", snippet: "What changed at Depot Bravo since last week?", created_at: at(25) },
  ],
};
const GB = 1024 ** 3;
export const USAGE: UsageStats = {
  conversations: 48, folders: 6, files: 37, questions: 612, answers: 598, grammar_checks: 1290,
  questions_per_day: [12, 18, 9, 22, 30, 14, 8, 26, 31, 19, 24, 35, 28, 21].map((count, i) => ({ day: new Date(2026, 3, 15 + i).toISOString().slice(0, 10), count })),
  models: [
    { model: "qwen3:4b-instruct", calls: 1430, prompt_tokens: 2_310_000, output_tokens: 640_000, tokens_per_second: 38.4 },
    { model: "nomic-embed-text", calls: 2210, prompt_tokens: 1_120_000, output_tokens: 0, tokens_per_second: null },
    { model: "qwen2.5vl:3b", calls: 64, prompt_tokens: 82_000, output_tokens: 21_000, tokens_per_second: 24.1 },
  ],
};
export const SYSTEM: SystemStatus = {
  cpu_percent: 23, memory_used: 9.4 * GB, memory_total: 16 * GB, disk_used: 212 * GB, disk_total: 476 * GB, app_memory: 0.42 * GB,
  ollama: {
    reachable: true,
    installed: [{ name: "qwen3:4b-instruct", size_bytes: 2.5 * GB }, { name: "nomic-embed-text", size_bytes: 0.27 * GB }, { name: "qwen2.5vl:3b", size_bytes: 3.2 * GB }],
    loaded: [{ name: "qwen3:4b-instruct", size_bytes: 3.4 * GB, vram_bytes: 3.1 * GB, expires_at: new Date(FILM_NOW + 30 * 60_000).toISOString() }],
  },
};
export const USER_MEMORY = { facts: ["I work in the operations section.", "Keep answers short and in plain words."] };
