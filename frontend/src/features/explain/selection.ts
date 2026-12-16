/** The text the user highlighted in a message, and where to show the "Explain" button. */
export type SelectedTerm = {
  term: string;
  /** The message around the highlight, so the right meaning is explained. */
  context: string;
  /** The highlight's top centre, in viewport pixels. */
  x: number;
  y: number;
};

/** Limits of POST /api/explain (core/constants.py). */
export const TERM_MAX_CHARS = 120;
export const CONTEXT_MAX_CHARS = 600;

/** Tidy a highlight: spaces squeezed, punctuation at the ends dropped; "" when too long. */
export function cleanTerm(raw: string): string {
  const term = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, "");
  return term.length > TERM_MAX_CHARS ? "" : term;
}

/** The part of the message around the term, at most `max` characters. */
export function contextAround(text: string, term: string, max = CONTEXT_MAX_CHARS): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const at = Math.max(0, flat.toLowerCase().indexOf(term.toLowerCase()));
  const start = Math.max(0, Math.min(at - Math.floor((max - term.length) / 2), flat.length - max));
  return flat.slice(start, start + max);
}
