// Projects: folders, memory, notes, tasks and the Today view.
import type {
  Folder,
  MemoryFact,
  Note,
  Task,
  TaskInput,
} from "@/shared/types/api";
import { dateOf, newId } from "../data/time";
import { db } from "../db";
import { DemoError, route } from "../router";

const now = () => new Date().toISOString();

/** Changes the item with this id in a list; returns the new list and the changed item. */
export function patched<T extends { id: string }>(
  items: T[],
  id: string,
  changes: Partial<T>,
) {
  const item = items.find((i) => i.id === id);
  if (!item) throw new DemoError("It was already deleted.", 404);
  const changed = { ...item, ...changes };
  return { items: items.map((i) => (i.id === id ? changed : i)), changed };
}

function changeFolder(id: string, changes: Partial<Folder>) {
  const { items, changed } = patched(db.folders, id, changes);
  db.folders = items;
  return changed;
}

function changeFact(
  projectId: string,
  factId: string,
  changes: Partial<MemoryFact>,
) {
  const { items, changed } = patched(
    db.facts[projectId] ?? [],
    factId,
    changes,
  );
  db.facts[projectId] = items;
  return changed;
}

const FOLDER_ROUTES = [
  route("GET", "/folders", () => db.folders),
  route("POST", "/folders", ({ body }) => {
    const { name } = body as { name: string };
    const folder: Folder = {
      id: newId(),
      name,
      created_at: now(),
      instructions: "",
      default_role_id: null,
    };
    db.folders = [...db.folders, folder];
    return folder;
  }),
  route("PATCH", "/folders/:id", ({ params: [id = ""], body }) =>
    changeFolder(id, body as Partial<Folder>),
  ),
  route("PUT", "/folders/:id/project", ({ params: [id = ""], body }) =>
    changeFolder(id, body as Partial<Folder>),
  ),
  route("DELETE", "/folders/:id", ({ params: [id] }) => {
    db.folders = db.folders.filter((f) => f.id !== id);
    db.chats = db.chats.map((c) =>
      c.folder_id === id ? { ...c, folder_id: null } : c,
    );
  }),
  route("GET", "/folders/:id/files", () => []),
];

const MEMORY_ROUTES = [
  route(
    "GET",
    "/folders/:id/memory",
    ({ params: [id = ""] }) => db.facts[id] ?? [],
  ),
  route("POST", "/folders/:id/memory", ({ params: [id = ""], body }) => {
    const { text } = body as { text: string };
    const fact = {
      id: newId(),
      text,
      pinned: false,
      source_conversation_id: null,
      created_at: now(),
    };
    db.facts[id] = [...(db.facts[id] ?? []), fact];
    return fact;
  }),
  route(
    "PATCH",
    "/folders/:id/memory/:id",
    ({ params: [id = "", factId = ""], body }) =>
      changeFact(id, factId, body as Partial<MemoryFact>),
  ),
  route(
    "DELETE",
    "/folders/:id/memory/:id",
    ({ params: [id = "", factId] }) => {
      db.facts[id] = (db.facts[id] ?? []).filter((f) => f.id !== factId);
    },
  ),
];

const NOTE_ROUTES = [
  route("GET", "/folders/:id/notes", ({ params: [id] }) =>
    db.notes.filter((n) => n.project_id === id),
  ),
  route("POST", "/folders/:id/notes", ({ params: [id = ""] }) => {
    const note: Note = {
      id: newId(),
      project_id: id,
      title: "",
      body: "",
      created_at: now(),
      updated_at: now(),
    };
    db.notes = [note, ...db.notes];
    return note;
  }),
  route("PATCH", "/notes/:id", ({ params: [id = ""], body }) => {
    const changes = { ...(body as Partial<Note>), updated_at: now() };
    const { items, changed } = patched(db.notes, id, changes);
    db.notes = items;
    return changed;
  }),
  route("DELETE", "/notes/:id", ({ params: [id] }) => {
    db.notes = db.notes.filter((n) => n.id !== id);
  }),
];

function today() {
  const open = db.tasks.filter((t) => !t.done);
  const date = dateOf(0);
  return {
    overdue: open.filter((t) => t.due_date !== null && t.due_date < date),
    due_today: open.filter((t) => t.due_date === date),
    upcoming_reminders: open.filter(
      (t) => t.remind_at !== null && t.due_date !== date,
    ),
    missed_reminders: [],
  };
}

const TASK_ROUTES = [
  route("GET", "/folders/:id/tasks", ({ params: [id] }) =>
    db.tasks.filter((t) => t.project_id === id),
  ),
  route("POST", "/folders/:id/tasks", ({ params: [id = ""], body }) => {
    const input = body as TaskInput;
    const task: Task = {
      id: newId(),
      project_id: id,
      title: input.title,
      done: input.done ?? false,
      due_date: input.due_date ?? null,
      remind_at: input.remind_at ?? null,
      repeat: input.repeat ?? "none",
      reminded: false,
      reminder_missed: false,
      created_at: now(),
    };
    db.tasks = [...db.tasks, task];
    return task;
  }),
  route("PATCH", "/tasks/:id", ({ params: [id = ""], body }) => {
    const { items, changed } = patched(db.tasks, id, body as Partial<Task>);
    db.tasks = items;
    return changed;
  }),
  route("DELETE", "/tasks/:id", ({ params: [id] }) => {
    db.tasks = db.tasks.filter((t) => t.id !== id);
  }),
  route("GET", "/today", today),
  route("GET", "/reminders/due", () => []),
];

export const PROJECT_ROUTES = [
  ...FOLDER_ROUTES,
  ...MEMORY_ROUTES,
  ...NOTE_ROUTES,
  ...TASK_ROUTES,
];
