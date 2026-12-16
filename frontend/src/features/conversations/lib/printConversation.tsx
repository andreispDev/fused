import { renderToStaticMarkup } from "react-dom/server";
import { printHtml } from "../../../shared/lib/printHtml";
import type { ConversationDetail } from "../../../shared/types/api";
import { PrintableConversation } from "../components/PrintableConversation";

/** Print the chat, or save it as PDF from the print dialog. Quiz answers are shown open. */
export function printConversation(conversation: ConversationDetail): void {
  const html = renderToStaticMarkup(<PrintableConversation conversation={conversation} />);
  printHtml(conversation.title, html.replaceAll("<details>", "<details open>"));
}
