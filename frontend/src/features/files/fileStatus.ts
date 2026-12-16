import type { FileStatus } from "../../shared/types/api";

/** Mirrors backend ALLOWED_FILE_TYPES (core/constants.py); the backend checks again. */
const CODE_TYPES =
  ".json,.html,.htm,.xml,.css,.js,.jsx,.ts,.tsx,.py,.java,.c,.h,.cpp,.cs,.go,.rs,.rb,.php," +
  ".kt,.swift,.sql,.sh,.ps1,.bat,.yaml,.yml,.toml,.ini,.cfg,.log";
export const ACCEPTED_FILE_TYPES = `.pdf,.docx,.pptx,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.gif,.bmp,.webp,${CODE_TYPES}`;

/** How often to ask the backend whether indexing is done. */
export const STATUS_POLL_MS = 1000;

export const fileKeys = {
  detail: (id: string) => ["files", id] as const,
};

/** Indexing is over (successfully or not): stop polling. */
export function isFinished(status: FileStatus | undefined): boolean {
  return status === "ready" || status === "error";
}
