import { FolderInput, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { Menu, type MenuItem } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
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
        "group relative flex animate-enter items-center rounded-lg transition-[background-color,color] duration-150",
        isActive ? "bg-muted font-medium text-fg" : "text-fg-muted hover:bg-muted hover:text-fg",
      )}
    >
      {isRenaming ? (
        <div className="flex h-8 flex-1 items-center">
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
          className={cn(navRowClass, "flex-1")}
          title={conversation.title}
        >
          {conversation.pinned && (
            <Pin className="size-3.5 shrink-0 fill-current text-fg" aria-label="Pinned" />
          )}
          <span className="truncate">{conversation.title}</span>
        </button>
      )}
      {!isRenaming && (
        <Menu
          label={`Options for ${conversation.title}`}
          items={items}
          className="mr-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
        />
      )}
    </li>
  );
}
