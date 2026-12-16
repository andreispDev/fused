import { sendJson } from "../../shared/lib/http";
import type { GrammarCheck, Rewrites } from "../../shared/types/api";

/** POST /api/grammar/check; `signal` cancels it when the text changes again. */
export function checkGrammar(text: string, signal?: AbortSignal): Promise<GrammarCheck> {
  return sendJson<GrammarCheck>("POST", "/grammar/check", { text }, signal);
}

/** POST /api/grammar/rewrite: fluent, standard and professional versions. */
export function rewriteText(text: string): Promise<Rewrites> {
  return sendJson<Rewrites>("POST", "/grammar/rewrite", { text });
}
