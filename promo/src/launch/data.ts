// The launch video's sample data (all fictional), served to the real app by the fake backend.
import type { Conversation, ConversationDetail, FileInfo, Folder, GrammarCheck, GrammarIssue, Message, SystemStatus, Task, Today, UsageStats } from "@/shared/types/api";
import * as F from "../app/fixtures";
import { live, type Route } from "../app/fakeBackend";
import { PROJECT, WORK_ROUTES } from "./workData";

const at = (day: number, hour = 9) => new Date(2026, 3, day, hour).toISOString();

export const CHAT = { handbook: "l-handbook", interest: "l-interest" } as const;
const { launch: LAUNCH, hiring: HIRING, shop: SHOP } = PROJECT;

const FOLDERS: Folder[] = [
  { id: LAUNCH, name: "Spring launch", created_at: at(1), instructions: "", default_role_id: "writer" },
  { id: HIRING, name: "Onboarding", created_at: at(3), instructions: "", default_role_id: "reader" },
  { id: SHOP, name: "Online shop", created_at: at(5), instructions: "", default_role_id: "reviewer" },
];

const chat = (id: string, title: string, day: number, extra: Partial<Conversation> = {}): Conversation => ({
  id, title, pinned: false, folder_id: null, role_id: null, created_at: at(day, 8), updated_at: at(day, 10), ...extra,
});
const CHATS: Conversation[] = [
  chat(CHAT.handbook, "Employee handbook", 27, { pinned: true }),
  chat("l-plan", "Launch plan", 26, { folder_id: LAUNCH }),
  chat("l-mail", "Announcement email", 26, { folder_id: LAUNCH }),
  chat("l-week", "First-week checklist", 25, { folder_id: HIRING }),
  chat(CHAT.interest, "Compound interest", 28),
  chat("l-notes", "Meeting notes", 24),
  chat("l-budget", "Budget questions", 22),
];

const file = (id: string, name: string, pages: number, chunks: number): FileInfo => ({
  id, original_name: name, mime: "application/octet-stream", size_bytes: 900_000, page_count: pages, chunk_count: chunks, status: "ready", error_msg: null, created_at: at(27),
});
const HANDBOOK_FILES = [file("lf-1", "employee-handbook.pdf", 48, 96), file("lf-2", "benefits-summary.docx", 6, 12)];

const message = (id: string, role: Message["role"], content: string, extra: Partial<Message> = {}): Message => ({
  id, role, content, mode: "general", created_at: at(28), sources: [], ...extra,
});
const source = (file_id: string, file_name: string, page: number, snippet: string) => ({
  page, chunk_index: page, score: 0.86, snippet, file_id, file_name, line: null,
});

const HANDBOOK_MESSAGES: Message[] = [
  message("lm-1", "user", "How many vacation days do new hires get?", { mode: "document" }),
  message(
    "lm-2",
    "assistant",
    "New hires get **15 vacation days** a year.\n\n- They can be used after the first **90 days**.\n- Ask your manager **two weeks** ahead.\n- Up to **5 unused days** move to the next year.",
    {
      mode: "document",
      sources: [
        source("lf-1", "employee-handbook.pdf", 12, "Full-time employees receive 15 vacation days per calendar year."),
        source("lf-2", "benefits-summary.docx", 3, "Up to five unused days carry over."),
      ],
    },
  ),
];

export const QUESTION = "What is compound interest?";
export const ANSWER = `## Quick Answer
Compound interest means you earn interest on your money **and** on the interest it already earned.

## Step-by-Step Explanation
1. You save **$100** at 5% a year.
2. After one year you have **$105**.
3. Next year, the 5% is counted on **$105**, not on $100.
4. Each year the growth gets a little bigger.

## Real-Life Example
Think of a snowball rolling down a hill. It picks up snow, gets bigger, and then picks up even more.

## Key Takeaways
- Interest earns interest.
- Starting early matters most.`;

const TYPED = "The new dashboard help our team works faster every days.";
export const GRAMMAR_TEXT = TYPED;
const issue = (original: string, suggestion: string): GrammarIssue => ({
  original, suggestion, reason: "", start: TYPED.indexOf(original), end: TYPED.indexOf(original) + original.length,
});
const GRAMMAR: GrammarCheck = {
  enabled: true,
  language: "en",
  corrected: "The new dashboard helps our team work faster every day.",
  issues: [issue("help", "helps"), issue("works", "work"), issue("every days", "every day")],
};
const REASONS = ["One dashboard, so the verb needs an s.", "After “helps our team”, use the plain verb.", "“Every” goes with one day."];

const task = (id: string, project_id: string, title: string, extra: Partial<Task>): Task => ({
  id, project_id, title, done: false, due_date: null, remind_at: null, repeat: "none", reminded: false, reminder_missed: false, created_at: at(20), ...extra,
});
const TODAY: Today = {
  overdue: [task("lt-1", LAUNCH, "Update the price list", { due_date: "2026-04-27" })],
  due_today: [
    task("lt-2", LAUNCH, "Send the announcement email", { due_date: "2026-04-28", remind_at: at(28, 13) }),
    task("lt-3", HIRING, "Prepare the welcome pack", { due_date: "2026-04-28" }),
  ],
  upcoming_reminders: [
    task("lt-4", HIRING, "First-day call with Maya", { due_date: "2026-04-29", remind_at: at(29, 9) }),
    task("lt-5", LAUNCH, "Weekly launch review", { due_date: "2026-04-30", repeat: "weekly", remind_at: at(30, 10) }),
  ],
  missed_reminders: [],
};

/** The dashboard's usage numbers when `p` (0–1) of the count-up is done. */
export function usageAt(p: number): UsageStats {
  const n = (value: number) => Math.round(value * p);
  const u = F.USAGE;
  return {
    ...u,
    conversations: n(u.conversations), folders: n(u.folders), files: n(u.files),
    questions: n(u.questions), answers: n(u.answers), grammar_checks: n(u.grammar_checks),
  };
}
export function systemAt(p: number): SystemStatus {
  return { ...F.SYSTEM, cpu_percent: F.SYSTEM.cpu_percent * p, memory_used: F.SYSTEM.memory_used * p, disk_used: F.SYSTEM.disk_used * p };
}

/** The first `p` of a text, cut at a word, with no half-open Markdown showing. */
export function streamed(text: string, p: number): string {
  if (p >= 1) return text;
  const cut = text.slice(0, Math.max(0, text.lastIndexOf(" ", Math.floor(text.length * p))));
  const clean = cut.replace(/\n(#+|-|\d+\.)?\s*$/, "");
  return (clean.match(/\*\*/g) ?? []).length % 2 ? `${clean}**` : clean;
}

/** What the dashboard shows now; the app refetches it when the dialog opens. */
export const dashboardNow = { usage: usageAt(1), system: systemAt(1) };

const detailOf = (id: string, messages: Message[], files: FileInfo[] = []): ConversationDetail => ({
  ...(CHATS.find((c) => c.id === id) ?? CHATS[0]!), messages, files,
});
export const handbookDetail = detailOf(CHAT.handbook, HANDBOOK_MESSAGES, HANDBOOK_FILES);
export const interestDetail = (answer: string) =>
  detailOf(CHAT.interest, [message("lm-3", "user", QUESTION), message("lm-4", "assistant", answer)]);

export const LAUNCH_ROUTES: Route[] = [
  ...WORK_ROUTES,
  ["GET", /^\/lock$/, () => ({ enabled: live.locked, locked: live.locked })],
  ["GET", /^\/folders$/, () => FOLDERS],
  ["GET", /^\/conversations$/, () => CHATS],
  ["GET", /^\/dashboard\/usage$/, () => dashboardNow.usage],
  ["GET", /^\/dashboard\/system$/, () => dashboardNow.system],
  ["GET", /^\/today/, () => TODAY],
  ["GET", /^\/reminders\/due$/, () => []],
  ["POST", /^\/grammar\/check$/, (_m, body) => {
    const text = (body as { text: string }).text;
    return text === TYPED ? GRAMMAR : { enabled: true, language: "en", corrected: text, issues: [] };
  }],
  ["POST", /^\/grammar\/explain$/, () => ({ reasons: REASONS })],
  ["POST", /^\/chat\/follow-ups$/, (_m, body) => ({
    questions: (body as { conversation_id: string }).conversation_id === CHAT.handbook
      ? ["Can unused days be paid out?", "Who approves my leave?"]
      : ["How is it different from simple interest?", "Can you show 10 years?"],
  })],
];
