import type { RoleBase } from "../../shared/types/api";

/** What each kind of role does, in plain words (shown in pickers and Settings). */
export const ROLE_DESCRIPTIONS: Record<RoleBase, string> = {
  tutor: "Teaches step by step, with an example and key points.",
  reader: "Answers only from the chat's files (and the project's shared files).",
  writer: "Writes letters, emails and documents, ready to use.",
  reviewer: "Checks your work and says what to fix, most important first.",
};

/** Limits that match the backend (core/constants.py). */
export const MAX_ROLE_NAME_LENGTH = 40;
export const MAX_INSTRUCTIONS_LENGTH = 2000;
