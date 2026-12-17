import type { Node as DocNode } from "@tiptap/pm/model";
import type { Editor } from "@tiptap/react";

/**
 * The editor's text as the grammar pane sees it (one line per paragraph), with the document
 * position of every character, so a fix can be put back at the exact spot and keep its styling.
 */
export type TextMap = { text: string; positions: number[]; end: number };

export function textMapOf(doc: DocNode): TextMap {
  let text = "";
  const positions: number[] = [];
  let isFirst = true;
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    if (!isFirst) {
      positions.push(pos); // the line break between two paragraphs
      text += "\n";
    }
    isFirst = false;
    node.forEach((child, offset) => {
      const start = pos + 1 + offset;
      const piece = child.isText ? (child.text ?? "") : "\n"; // a hard break is a new line
      for (let i = 0; i < piece.length; i += 1) positions.push(start + i);
      text += piece;
    });
    return false;
  });
  const last = positions.at(-1);
  return { text, positions, end: last === undefined ? 1 : last + 1 };
}

const startOf = (map: TextMap, index: number) =>
  index < map.positions.length ? (map.positions[index] ?? map.end) : map.end;
const endOf = (map: TextMap, index: number) =>
  index === 0 ? startOf(map, 0) : (map.positions[index - 1] ?? map.end - 1) + 1;

/** Change only the part of the editor that differs from `next` (a grammar fix or a rewrite). */
export function applyText(editor: Editor, next: string): void {
  const map = textMapOf(editor.state.doc);
  const old = map.text;
  if (old === next) return;
  let head = 0;
  while (head < old.length && head < next.length && old[head] === next[head]) head += 1;
  let tail = 0;
  while (
    tail < old.length - head &&
    tail < next.length - head &&
    old[old.length - 1 - tail] === next[next.length - 1 - tail]
  )
    tail += 1;
  const range = { from: startOf(map, head), to: endOf(map, old.length - tail) };
  const [first = "", ...rest] = next.slice(head, next.length - tail).split("\n");
  // Each new line splits the paragraph there, so styles and the rest of the letter stay.
  const tr = editor.state.tr.insertText(first, range.from, range.to);
  let position = range.from + first.length;
  for (const line of rest) {
    tr.split(position);
    position += 2; // past the end of one paragraph and the start of the next
    if (line) tr.insertText(line, position);
    position += line.length;
  }
  editor.view.dispatch(tr);
}
