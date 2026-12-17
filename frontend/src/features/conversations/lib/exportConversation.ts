import type { ConversationDetail, Message } from "../../../shared/types/api";
import { withoutPageTags } from "../../../shared/lib/pageTags";
import { sourcePages } from "../../../shared/lib/sourcePages";

const SPEAKER = { user: "You", assistant: "Train of Thoughts", system: "System" } as const;

function sourcesOf(message: Message): string {
  if (message.sources.length === 0) return "";
  return `\n\n*Sources: ${sourcePages(message.sources)}*`;
}

/** "Document: a.pdf" or "Documents: a.pdf, b.pdf"; empty for a General chat. */
export function documentNames(conversation: ConversationDetail): string {
  const names = conversation.files.map((file) => file.original_name);
  if (names.length === 0) return "";
  return `${names.length > 1 ? "Documents" : "Document"}: ${names.join(", ")}`;
}

/** The whole chat as one Markdown file: title, then each question and answer in order. */
export function conversationToMarkdown(conversation: ConversationDetail): string {
  const header = [`# ${conversation.title}`];
  const documents = documentNames(conversation);
  if (documents) header.push(`*${documents}*`);
  // Bold names and rules, not headings: answers already use ## headings of their own.
  const turns = conversation.messages.map(
    (message) =>
      `**${SPEAKER[message.role]}**\n\n${withoutPageTags(message.content)}${sourcesOf(message)}`,
  );
  return `${header.join("\n\n")}\n\n${turns.join("\n\n---\n\n")}\n`;
}
