import { FileDown, Printer } from "lucide-react";
import { IconButton } from "../../../shared/components/IconButton";
import { downloadText, safeFileName } from "../../../shared/lib/download";
import { useActiveConversation } from "../activeConversationStore";
import { useConversationDetail } from "../hooks/useConversations";
import { conversationToMarkdown } from "../lib/exportConversation";
import { printConversation } from "../lib/printConversation";

/** Save the open chat as a Markdown file, or print it / save it as PDF. */
export function ExportButtons() {
  const { activeId } = useActiveConversation();
  const conversation = useConversationDetail(activeId).data;
  if (!conversation || conversation.messages.length === 0) return null;

  return (
    <div className="ml-auto flex animate-fade items-center">
      <IconButton
        icon={FileDown}
        label="Export as Markdown"
        onClick={() =>
          downloadText(
            safeFileName(conversation.title, "md"),
            conversationToMarkdown(conversation),
            "text/markdown",
          )
        }
      />
      <IconButton
        icon={Printer}
        label="Print or save as PDF"
        onClick={() => printConversation(conversation)}
      />
    </div>
  );
}
