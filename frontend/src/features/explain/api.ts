import { sendJson } from "../../shared/lib/http";

/** POST /api/explain: a short Markdown explanation of a highlighted word or phrase. */
export async function explainTerm(
  term: string,
  context: string,
  signal?: AbortSignal,
): Promise<string> {
  const reply = await sendJson<{ explanation: string }>(
    "POST",
    "/explain",
    { term, context },
    signal,
  );
  return reply.explanation;
}
