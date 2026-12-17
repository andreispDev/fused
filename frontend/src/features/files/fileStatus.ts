import type { FileStatus } from "../../shared/types/api";

/** Mirrors backend ALLOWED_FILE_TYPES (core/constants.py); the backend checks again. */
const CODE_TYPES =
  ".json,.html,.htm,.xml,.css,.js,.jsx,.ts,.tsx,.py,.java,.c,.h,.cpp,.cs,.go,.rs,.rb,.php," +
  ".kt,.swift,.sql,.sh,.ps1,.bat,.yaml,.yml,.toml,.ini,.cfg,.log";
export const ACCEPTED_FILE_TYPES = `.pdf,.docx,.pptx,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.gif,.bmp,.webp,${CODE_TYPES}`;

/** How often to ask the backend whether indexing is done. */
export const STATUS_POLL_MS = 1000;

/** Uploads sent at once: enough to keep the backend busy without flooding it. */
export const UPLOAD_CONCURRENCY = 3;

/** Files taken from one dropped folder (a code folder can hold thousands). */
export const MAX_FOLDER_FILES = 100;

/** The file types the app reads, e.g. ".pdf" (for files found inside a dropped folder). */
export function isAcceptedFile(name: string): boolean {
  const dot = name.lastIndexOf(".");
  return dot > 0 && ACCEPTED_FILE_TYPES.split(",").includes(name.slice(dot).toLowerCase());
}

export const fileKeys = {
  detail: (id: string) => ["files", id] as const,
};

/** Indexing is over (successfully or not): stop polling. */
export function isFinished(status: FileStatus | undefined): boolean {
  return status === "ready" || status === "error";
}
