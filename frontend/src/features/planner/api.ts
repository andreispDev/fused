import { deleteResource, getJson, postNoContent, sendJson } from "../../shared/lib/http";
import type { Note, Reminder, Task, TaskInput, Today } from "../../shared/types/api";

const project = (id: string) => `/folders/${encodeURIComponent(id)}`;

/** GET /api/folders/{id}/notes: last changed first. */
export function listNotes(projectId: string): Promise<Note[]> {
  return getJson<Note[]>(`${project(projectId)}/notes`);
}

/** POST /api/folders/{id}/notes */
export function createNote(projectId: string): Promise<Note> {
  return sendJson<Note>("POST", `${project(projectId)}/notes`, { title: "", body: "" });
}

/** PATCH /api/notes/{id} */
export function updateNote(id: string, changes: { title?: string; body?: string }): Promise<Note> {
  return sendJson<Note>("PATCH", `/notes/${encodeURIComponent(id)}`, changes);
}

/** DELETE /api/notes/{id} */
export function deleteNote(id: string): Promise<void> {
  return deleteResource(`/notes/${encodeURIComponent(id)}`);
}

/** GET /api/folders/{id}/tasks: oldest first. */
export function listTasks(projectId: string): Promise<Task[]> {
  return getJson<Task[]>(`${project(projectId)}/tasks`);
}

/** POST /api/folders/{id}/tasks */
export function createTask(projectId: string, task: TaskInput): Promise<Task> {
  return sendJson<Task>("POST", `${project(projectId)}/tasks`, task);
}

/** PATCH /api/tasks/{id}: only the fields sent change. */
export function updateTask(id: string, changes: Partial<TaskInput>): Promise<Task> {
  return sendJson<Task>("PATCH", `/tasks/${encodeURIComponent(id)}`, changes);
}

/** DELETE /api/tasks/{id} */
export function deleteTask(id: string): Promise<void> {
  return deleteResource(`/tasks/${encodeURIComponent(id)}`);
}

/** GET /api/today for the user's own date. */
export function getToday(localDate: string): Promise<Today> {
  return getJson<Today>(`/today?local_date=${encodeURIComponent(localDate)}`);
}

/** GET /api/reminders/due */
export function dueReminders(): Promise<Reminder[]> {
  return getJson<Reminder[]>("/reminders/due");
}

/** POST /api/reminders/{task_id}/shown */
export function reminderShown(taskId: string): Promise<void> {
  return postNoContent(`/reminders/${encodeURIComponent(taskId)}/shown`, {});
}
