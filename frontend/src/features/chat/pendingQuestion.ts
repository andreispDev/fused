import type { Message } from "../../shared/types/api";

/**
 * The question being answered, unless the saved history already shows it. A new chat loads its
 * history while the answer streams, and that history has the question in it already.
 */
export function notYetSaved(messages: Message[], question: string | null): string | null {
  const last = messages.at(-1);
  const isSaved = last?.role === "user" && last.content === question;
  return isSaved ? null : question;
}
