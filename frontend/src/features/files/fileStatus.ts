import type { FileStatus } from "../../shared/types/api";

/** Mirrors backend ALLOWED_FILE_TYPES (core/constants.py); the backend checks again. */
export const ACCEPTED_FILE_TYPES = ".pdf,.docx,.txt,.md,.csv,.xlsx";

/** How often to ask the backend whether indexing is done. */
export const STATUS_POLL_MS = 1000;

export const fileKeys = {
  detail: (id: string) => ["files", id] as const,
};

/** Indexing is over (successfully or not): stop polling. */
export function isFinished(status: FileStatus | undefined): boolean {
  return status === "ready" || status === "error";
}
