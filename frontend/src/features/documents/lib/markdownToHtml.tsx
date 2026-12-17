import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "../../../shared/components/Markdown";

/** An answer's Markdown as the same HTML the chat shows (to make a Word or Excel file of it). */
export function markdownToHtml(text: string): string {
  return renderToStaticMarkup(<Markdown text={text} />);
}
