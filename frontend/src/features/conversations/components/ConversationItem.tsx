import { FolderInput, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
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
        "group relative flex animate-fade items-center rounded-lg transition-colors",
        isActive ? "bg-muted text-fg" : "text-fg-muted hover:bg-muted/60 hover:text-fg",
      )}
    >
      {/* A small bar marks the open chat. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-fg transition-[opacity,scale] duration-(--duration-base)",
          isActive ? "opacity-100" : "scale-y-0 opacity-0",
        )}
      />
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
          className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
          title={conversation.title}
        >
          {conversation.pinned && (
            <Pin className="size-3 shrink-0 text-fg-subtle" aria-label="Pinned" />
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
