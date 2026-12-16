import { sendJson } from "../../shared/lib/http";
import type { GrammarCheck } from "../../shared/types/api";

/** POST /api/grammar/check; `signal` cancels it when the text changes again. */
export function checkGrammar(text: string, signal?: AbortSignal): Promise<GrammarCheck> {
  return sendJson<GrammarCheck>("POST", "/grammar/check", { text }, signal);
}
