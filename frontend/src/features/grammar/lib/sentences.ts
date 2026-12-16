const SENTENCE_END = /[.!?]+["')\]]*\s+|\n+/g;

/** Where the sentence(s) holding text[start..end) begin and end. */
function sentenceBounds(text: string, start: number, end: number) {
  let from = 0;
  let to = text.length;
  for (const match of text.matchAll(SENTENCE_END)) {
    const boundary = match.index + match[0].length;
    if (boundary <= start) from = boundary;
    else if (match.index >= end) {
      to = match.index + match[0].trimEnd().length;
      break;
    }
  }
  return { from, to };
}

/** The whole sentence around a fix, before and after the fix, so it reads as a sentence. */
export function sentenceWithFix(
  text: string,
  fix: { start: number; end: number; suggestion: string },
) {
  const { from, to } = sentenceBounds(text, fix.start, fix.end);
  const before = text.slice(from, to);
  const after = text.slice(from, fix.start) + fix.suggestion + text.slice(fix.end, to);
  return { before: before.trim(), after: after.trim() };
}
