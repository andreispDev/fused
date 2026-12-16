export type DiffPart = { kind: "same" | "removed" | "added"; text: string };

/** The words of a text (spaces only separate them; DiffText puts one back between parts). */
function tokens(text: string): string[] {
  return text.split(/\s+/).filter((token) => token !== "");
}

/** Longest-common-subsequence lengths: at(i, j) = common words of a[i:] and b[j:]. */
function lcsTable(a: string[], b: string[]): (i: number, j: number) => number {
  const width = b.length + 1;
  const table = new Array<number>((a.length + 1) * width).fill(0);
  const at = (i: number, j: number) => table[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  return at;
}

function push(parts: DiffPart[], kind: DiffPart["kind"], text: string) {
  const last = parts[parts.length - 1];
  if (last?.kind === kind) last.text += ` ${text}`;
  else parts.push({ kind, text });
}

/** Word-level difference from `before` to `after` (small texts: one fix at a time). */
export function diffWords(before: string, after: string): DiffPart[] {
  const a = tokens(before);
  const b = tokens(after);
  const lcs = lcsTable(a, b);
  const parts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const word = a[i] ?? "";
    const other = b[j] ?? "";
    if (word === other) {
      push(parts, "same", word);
      i++;
      j++;
    } else if (lcs(i + 1, j) >= lcs(i, j + 1)) {
      push(parts, "removed", word);
      i++;
    } else {
      push(parts, "added", other);
      j++;
    }
  }
  a.slice(i).forEach((token) => push(parts, "removed", token));
  b.slice(j).forEach((token) => push(parts, "added", token));
  return parts;
}
