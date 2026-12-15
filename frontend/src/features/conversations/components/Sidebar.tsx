import { Plus, TrainFront } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { useActiveConversation } from "../activeConversationStore";
import { useConversationList, useDeleteConversation } from "../hooks/useConversations";
import { ConversationItem } from "./ConversationItem";

type Props = { footer?: ReactNode };

/** App name, new chat, the conversation history, and a footer slot (Settings). */
export function Sidebar({ footer }: Props) {
  const { data: conversations = [], isPending } = useConversationList();
  const { activeId, setActiveId } = useActiveConversation();
  const deleteWithConfirm = useDeleteConversation();

  return (
    <nav
      aria-label="Conversations"
      className="flex w-64 shrink-0 flex-col border-r border-border bg-surface"
    >
      <div className="flex h-14 items-center gap-2 px-5">
        <TrainFront className="size-4.5" aria-hidden="true" />
        <span className="text-[15px] font-semibold tracking-tight">Train of Thoughts</span>
      </div>
      <div className="px-3 pb-4">
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setActiveId(null)}
        >
          <Plus className="size-4" aria-hidden="true" />
          New chat
        </Button>
      </div>
      <h2 className="px-5 pb-2 text-xs font-medium text-fg-subtle">Recent</h2>
      {!isPending && conversations.length === 0 && (
        <p className="px-5 text-sm text-fg-subtle">No chats yet.</p>
      )}
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            title={conversation.title}
            isActive={conversation.id === activeId}
            onSelect={() => setActiveId(conversation.id)}
            onDelete={() => deleteWithConfirm(conversation)}
          />
        ))}
      </ul>
      {footer && <div className="border-t border-border p-3">{footer}</div>}
    </nav>
  );
}
