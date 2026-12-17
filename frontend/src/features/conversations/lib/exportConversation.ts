import type { ConversationDetail, Message } from "../../../shared/types/api";
import { withoutPageTags } from "../../../shared/lib/pageTags";

const SPEAKER = { user: "You", assistant: "Train of Thoughts", system: "System" } as const;

function sourcesOf(message: Message): string {
  if (message.sources.length === 0) return "";
  const pages = [...new Set(message.sources.map((source) => source.page))].sort((a, b) => a - b);
  return `\n\n*Sources: page${pages.length > 1 ? "s" : ""} ${pages.join(", ")}*`;
}

/** The whole chat as one Markdown file: title, then each question and answer in order. */
export function conversationToMarkdown(conversation: ConversationDetail): string {
  const header = [`# ${conversation.title}`];
  if (conversation.active_file)
    header.push(`*Document: ${conversation.active_file.original_name}*`);
  // Bold names and rules, not headings: answers already use ## headings of their own.
  const turns = conversation.messages.map(
    (message) =>
      `**${SPEAKER[message.role]}**\n\n${withoutPageTags(message.content)}${sourcesOf(message)}`,
  );
  return `${header.join("\n\n")}\n\n${turns.join("\n\n---\n\n")}\n`;
}
