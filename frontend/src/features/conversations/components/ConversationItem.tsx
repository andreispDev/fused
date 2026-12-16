import { Trash2 } from "lucide-react";
import { IconButton } from "../../../shared/components/IconButton";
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
      <button
        type="button"
        onClick={onSelect}
        aria-current={isActive ? "page" : undefined}
        className="flex h-9 min-w-0 flex-1 items-center rounded-lg px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
        title={title}
      >
        <span className="truncate">{title}</span>
      </button>
      <IconButton
        icon={Trash2}
        label={`Delete ${title}`}
        tone="danger"
        size="sm"
        onClick={onDelete}
        className="mr-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
      />
    </li>
  );
}
