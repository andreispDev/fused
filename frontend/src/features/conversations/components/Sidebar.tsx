import { SquarePen, TrainFront } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { useActiveConversation } from "../activeConversationStore";
import { useConversationList, useDeleteConversation } from "../hooks/useConversations";
import { ConversationItem } from "./ConversationItem";

type Props = { footer?: ReactNode };

/** App name, new chat, the conversation history, and a footer slot (Settings). */
export function Sidebar({ footer }: Props) {
  const { data: conversations = [], isPending } = useConversationList();
  const { activeId, setActiveId } = useActiveConversation();
  const deletion = useDeleteConversation();

  return (
    <nav
      aria-label="Conversations"
      className="flex w-64 shrink-0 flex-col border-r border-border bg-surface"
    >
      <div className="flex h-14 items-center gap-2.5 px-4">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-fg">
          <TrainFront className="size-4" aria-hidden="true" />
        </span>
        <span className="text-[0.9375rem] font-semibold tracking-tight">Train of Thoughts</span>
      </div>
      <div className="px-3 pb-4">
        <Button
          variant="secondary"
          className="w-full justify-center"
          onClick={() => setActiveId(null)}
        >
          <SquarePen className="size-4" aria-hidden="true" />
          New chat
        </Button>
      </div>
      <h2 className="px-6 pb-2 text-xs font-medium text-fg-subtle">Recent</h2>
      {!isPending && conversations.length === 0 && (
        <p className="animate-fade px-6 text-sm text-fg-subtle">No chats yet.</p>
      )}
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            title={conversation.title}
            isActive={conversation.id === activeId}
            onSelect={() => setActiveId(conversation.id)}
            onDelete={() => deletion.ask(conversation)}
          />
        ))}
      </ul>
      {footer && <div className="border-t border-border p-3">{footer}</div>}
      <ConfirmDialog
        title="Delete chat?"
        message={`"${deletion.target?.title ?? ""}" and its messages and file will be deleted. This can't be undone.`}
        isOpen={deletion.isOpen}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
    </nav>
  );
}
