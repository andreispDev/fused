export type TextPart = { text: string; isMatch: boolean };

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Splits `text` into parts, marking every place a searched word appears (any case). */
export function splitMatches(text: string, words: string[]): TextPart[] {
  if (words.length === 0) return [{ text, isMatch: false }];
  const pattern = new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi");
  return text
    .split(pattern)
    .filter(Boolean)
    .map((part) => ({ text: part, isMatch: words.includes(part.toLowerCase()) }));
}
