import { MessageSquare, Trash2 } from "lucide-react";
import { cn } from "../../../shared/lib/cn";

type Props = {
  title: string;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
};

/** One row in the sidebar: open on click, delete with the trash icon. */
export function ConversationItem({ title, isActive, onSelect, onDelete }: Props) {
  return (
    <li
      className={cn(
        "group flex items-center rounded-lg transition-colors",
        isActive ? "bg-muted text-fg" : "text-fg-muted hover:bg-muted/60 hover:text-fg",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={isActive ? "page" : undefined}
        className="flex h-9 min-w-0 flex-1 items-center gap-3 rounded-lg px-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
        title={title}
      >
        <MessageSquare className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{title}</span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${title}`}
        className="mr-1 rounded-md p-1.5 text-fg-subtle opacity-0 group-hover:opacity-100 hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}
