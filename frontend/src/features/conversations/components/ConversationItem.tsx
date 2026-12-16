import { FolderInput, MessageSquare, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { Menu, type MenuItem } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import type { Conversation } from "../../../shared/types/api";
import { MAX_TITLE_LENGTH } from "../limits";

type Props = {
  conversation: Conversation;
  isActive: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onTogglePin: () => void;
  onMove: () => void;
  onDelete: () => void;
};

/** One row in the sidebar: open on click; rename, pin, move or delete from the ⋯ menu. */
export function ConversationItem(props: Props) {
  const { conversation, isActive, onSelect, onRename } = props;
  const [isRenaming, setIsRenaming] = useState(false);
  const items: MenuItem[] = [
    { label: "Rename", icon: Pencil, onSelect: () => setIsRenaming(true) },
    conversation.pinned
      ? { label: "Unpin", icon: PinOff, onSelect: props.onTogglePin }
      : { label: "Pin", icon: Pin, onSelect: props.onTogglePin },
    { label: "Move to folder", icon: FolderInput, onSelect: props.onMove },
    { label: "Delete", icon: Trash2, onSelect: props.onDelete, tone: "danger" },
  ];

  return (
    <li
      className={cn(
        "group relative flex animate-enter items-center rounded-[8px] transition-[background-color,color] duration-150",
        isActive ? "bg-primary-soft text-fg" : "text-fg-muted hover:bg-muted hover:text-fg",
      )}
    >
      {isRenaming ? (
        <div className="flex h-9 flex-1 items-center px-1">
          <InlineNameInput
            initial={conversation.title}
            label="Chat name"
            maxLength={MAX_TITLE_LENGTH}
            onSave={(title) => {
              onRename(title);
              setIsRenaming(false);
            }}
            onCancel={() => setIsRenaming(false)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          onDoubleClick={() => setIsRenaming(true)}
          aria-current={isActive ? "page" : undefined}
          className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-[8px] px-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
          title={conversation.title}
        >
          {conversation.pinned ? (
            <Pin className="size-4 shrink-0 fill-current text-fg" aria-label="Pinned" />
          ) : (
            <MessageSquare
              className={cn(
                "size-4 shrink-0 transition-colors",
                isActive ? "fill-current text-fg" : "text-fg-subtle group-hover:text-fg-muted",
              )}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{conversation.title}</span>
        </button>
      )}
      {!isRenaming && (
        <Menu
          label={`Options for ${conversation.title}`}
          items={items}
          className="mr-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        />
      )}
    </li>
  );
}
