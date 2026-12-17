import type { DocBlock, DocRun } from "../../../shared/types/api";

type Style = Pick<DocRun, "bold" | "italic" | "underline">;
const STYLE_TAGS: Record<string, keyof Style> = {
  strong: "bold",
  b: "bold",
  em: "italic",
  i: "italic",
  u: "underline",
};
const CONTAINERS = new Set(["div", "section", "article", "main", "details", "body"]);

function runsOf(node: Node, style: Style = {}): DocRun[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    return text ? [{ text, ...style }] : [];
  }
  if (!(node instanceof Element)) return [];
  const tag = node.tagName.toLowerCase();
  if (tag === "br") return [{ text: "\n", ...style }];
  const key = STYLE_TAGS[tag];
  const inner = key ? { ...style, [key]: true } : style;
  return [...node.childNodes].flatMap((child) => runsOf(child, inner));
}

/** Join neighbours with the same style, and drop the layout whitespace HTML adds. */
function tidy(runs: DocRun[]): DocRun[] {
  const out: DocRun[] = [];
  for (const run of runs) {
    const last = out.at(-1);
    const same =
      last &&
      !!last.bold === !!run.bold &&
      !!last.italic === !!run.italic &&
      !!last.underline === !!run.underline;
    if (same) last.text += run.text;
    else out.push({ ...run });
  }
  return out.filter((run) => run.text.trim() !== "" || run.text === " ");
}

function listItems(list: Element, kind: "bullet" | "number"): DocBlock[] {
  return [...list.children].flatMap((item) => {
    const nested = [...item.children].filter((c) => ["ul", "ol"].includes(c.tagName.toLowerCase()));
    const own = [...item.childNodes].filter((c) => !(c instanceof Element && nested.includes(c)));
    const block: DocBlock = { kind, runs: tidy(own.flatMap((child) => runsOf(child))) };
    return [block, ...nested.flatMap((sub) => blocksOf(sub))];
  });
}

function tableRows(table: Element): string[][] {
  return [...table.querySelectorAll("tr")].map((row) =>
    [...row.children].map((cell) => (cell.textContent ?? "").trim()),
  );
}

function blocksOf(element: Element): DocBlock[] {
  const tag = element.tagName.toLowerCase();
  if (/^h[1-6]$/.test(tag))
    return [{ kind: "heading", level: Number(tag[1]), runs: tidy(runsOf(element)) }];
  if (tag === "ul") return listItems(element, "bullet");
  if (tag === "ol") return listItems(element, "number");
  if (tag === "table") return [{ kind: "table", rows: tableRows(element) }];
  if (tag === "pre") return [{ kind: "code", runs: [{ text: element.textContent ?? "" }] }];
  if (tag === "hr") return [];
  if (tag === "blockquote")
    return [...element.children].flatMap(blocksOf).map((block) => ({ ...block, kind: "quote" }));
  if (CONTAINERS.has(tag) && element.children.length > 0)
    return [...element.children].flatMap(blocksOf);
  const runs = tidy(runsOf(element));
  return runs.length > 0 ? [{ kind: "paragraph", runs }] : [];
}

/** A letter's or an answer's HTML as the blocks a Word file is made of. */
export function htmlToBlocks(html: string): DocBlock[] {
  const body = new DOMParser().parseFromString(html, "text/html").body;
  return [...body.children].flatMap(blocksOf);
}

/** Just the tables, for Excel. */
export function tablesOf(html: string): string[][][] {
  return htmlToBlocks(html)
    .filter((block) => block.kind === "table")
    .map((block) => block.rows ?? []);
}
