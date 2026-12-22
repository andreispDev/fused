// The sample projects: chats, notes, tasks, memory and documents. Every name is made up.
import type {
  Conversation,
  Folder,
  MemoryFact,
  Note,
  Role,
  Task,
} from "@/shared/types/api";
import { at, dateOf } from "./time";

export const PROJECT = {
  launch: "p-launch",
  hiring: "p-hiring",
  shop: "p-shop",
} as const;
export const CHAT = { handbook: "c-handbook", interest: "c-interest" } as const;

const folder = (
  id: string,
  name: string,
  instructions: string,
  role: string,
): Folder => ({
  id,
  name,
  created_at: at(-30),
  instructions,
  default_role_id: role,
});
export const FOLDERS = [
  folder(
    PROJECT.launch,
    "Spring launch",
    "Keep every text short and friendly.",
    "writer",
  ),
  folder(
    PROJECT.hiring,
    "Onboarding",
    "Help new team members find their way.",
    "reader",
  ),
  folder(
    PROJECT.shop,
    "Online shop",
    "This folder holds the code of the web shop.",
    "reviewer",
  ),
];

const role = (id: Role["base"], name: string): Role => ({
  id,
  name,
  base: id,
  instructions: "",
  answer_format: null,
  built_in: true,
});
export const ROLES = [
  role("tutor", "Tutor"),
  role("reader", "Reader"),
  role("writer", "Writer"),
  role("reviewer", "Reviewer"),
];

const chat = (
  id: string,
  title: string,
  daysAgo: number,
  extra: Partial<Conversation> = {},
): Conversation => ({
  id,
  title,
  pinned: false,
  folder_id: null,
  role_id: null,
  created_at: at(-daysAgo, 8),
  updated_at: at(-daysAgo, 10),
  ...extra,
});
export const CHATS = [
  chat(CHAT.handbook, "Employee handbook", 1, { pinned: true }),
  chat("c-email", "Announcement email", 2, {
    folder_id: PROJECT.launch,
    role_id: "writer",
  }),
  chat(CHAT.interest, "Compound interest", 1),
];

const fact = (id: string, text: string, pinned = false): MemoryFact => ({
  id,
  text,
  pinned,
  source_conversation_id: null,
  created_at: at(-9),
});
export const FACTS: Record<string, MemoryFact[]> = {
  [PROJECT.launch]: [
    fact("m-1", "Maya answers customers on launch day.", true),
    fact("m-2", "The launch email goes out at 13:00."),
  ],
  [PROJECT.hiring]: [fact("m-3", "New team members start on Mondays.")],
  [PROJECT.shop]: [fact("m-4", "The shop is written in Python (Flask).")],
};

const note = (
  id: string,
  title: string,
  body: string,
  daysAgo: number,
): Note => ({
  id,
  project_id: PROJECT.launch,
  title,
  body,
  created_at: at(-daysAgo),
  updated_at: at(-daysAgo, 11),
});
export const NOTES = [
  note(
    "n-1",
    "Launch day plan",
    "## Before 9:00\n- Prices are updated\n- The announcement email is ready\n\n## At launch\n1. Send the email\n2. Post on the website\n3. Watch the first orders\n\n**Decided:** Maya answers customers on the first day.",
    1,
  ),
  note(
    "n-2",
    "Questions from customers",
    "- When does it ship?\n- Is there a student price?",
    3,
  ),
];

const task = (
  id: string,
  project_id: string,
  title: string,
  extra: Partial<Task>,
): Task => ({
  id,
  project_id,
  title,
  done: false,
  due_date: null,
  remind_at: null,
  repeat: "none",
  reminded: false,
  reminder_missed: false,
  created_at: at(-8),
  ...extra,
});
export const TASKS = [
  task("t-1", PROJECT.launch, "Update the price list", {
    due_date: dateOf(-1),
  }),
  task("t-2", PROJECT.launch, "Send the announcement email", {
    due_date: dateOf(0),
  }),
  task("t-3", PROJECT.hiring, "Prepare the welcome pack", {
    due_date: dateOf(0),
  }),
  task("t-4", PROJECT.hiring, "First-day call with Maya", {
    due_date: dateOf(1),
    remind_at: at(1, 9),
  }),
  task("t-5", PROJECT.launch, "Weekly launch review", {
    due_date: dateOf(2),
    remind_at: at(2, 10),
    repeat: "weekly",
  }),
];
