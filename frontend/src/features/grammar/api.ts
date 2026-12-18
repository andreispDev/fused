import { sendJson } from "../../shared/lib/http";
import type { GrammarCheck, GrammarIssue, GrammarReasons, Rewrites } from "../../shared/types/api";

/** POST /api/grammar/check; `signal` cancels it when the text changes again. */
export function checkGrammar(text: string, signal?: AbortSignal): Promise<GrammarCheck> {
  return sendJson<GrammarCheck>("POST", "/grammar/check", { text }, signal);
}

/** POST /api/grammar/explain: why each fix was made (the check itself is fast and has none). */
export function explainFixes(corrected: string, issues: GrammarIssue[]): Promise<GrammarReasons> {
  const changes = issues.map(({ original, suggestion }) => ({ original, suggestion }));
  return sendJson<GrammarReasons>("POST", "/grammar/explain", { corrected, changes });
}

/** POST /api/grammar/rewrite: fluent, standard and professional versions. */
export function rewriteText(text: string): Promise<Rewrites> {
  return sendJson<Rewrites>("POST", "/grammar/rewrite", { text });
}
