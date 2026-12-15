import { Button } from "../../../shared/components/Button";
import { useActiveConversation } from "../activeConversationStore";
import { useConversationList, useDeleteConversation } from "../hooks/useConversations";
import { ConversationItem } from "./ConversationItem";

/** Conversation history: new chat, open, delete. */
export function Sidebar() {
  const { data: conversations = [], isPending } = useConversationList();
  const { activeId, setActiveId } = useActiveConversation();
  const deleteWithConfirm = useDeleteConversation();

  return (
    <nav
      aria-label="Conversations"
      className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white"
    >
      <div className="p-3">
        <Button className="w-full" onClick={() => setActiveId(null)}>
          + New chat
        </Button>
      </div>
      {!isPending && conversations.length === 0 && (
        <p className="px-4 text-sm text-slate-500">No chats yet.</p>
      )}
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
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
    </nav>
  );
}
