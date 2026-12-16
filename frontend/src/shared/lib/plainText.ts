/** Answer Markdown as plain sentences: for reading aloud and for the grammar checker. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " (code) ") // code is not worth reading aloud
    .replace(/<details>[\s\S]*?<\/details>/g, " ") // the quiz answer stays hidden
    .replace(/<[^>]+>/g, " ") // <details> and other tags
    .replace(/\[p\. (\d+)\]/g, "") // page tags would interrupt every sentence
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // links and images: keep the text
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, "") // table separator rows
    .replace(/\|/g, ", ")
    .replace(/[#*_`>~]/g, "")
    .replace(/[\p{Extended_Pictographic}️]/gu, "") // emoji headers
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}
