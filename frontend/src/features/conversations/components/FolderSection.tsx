import {
  ChevronRight,
  Folder as FolderIcon,
  NotebookPen,
  Pencil,
  Settings2,
  SquarePen,
  Trash2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { Menu } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import type { Folder } from "../../../shared/types/api";
import { MAX_FOLDER_NAME_LENGTH } from "../limits";

type Props = {
  folder: Folder;
  count: number;
  onRename: (name: string) => void;
  onDelete: () => void;
  onNewChat: () => void;
  onOpenProject: () => void;
  onOpenNotes: () => void;
  children: ReactNode;
};

/** A folder heading that opens and closes its list of chats. */
export function FolderSection(props: Props) {
  const { folder, count, onRename, onDelete, onNewChat, onOpenProject, onOpenNotes } = props;
  const [isOpen, setIsOpen] = useState(true);
  const [isRenaming, setIsRenaming] = useState(false);
  return (
    <li className="group/folder">
      <div className="group flex items-center rounded-lg text-fg-muted transition-colors hover:bg-muted hover:text-fg">
        {isRenaming ? (
          <div className="flex h-8 flex-1 items-center">
            <InlineNameInput
              initial={folder.name}
              label="Folder name"
              maxLength={MAX_FOLDER_NAME_LENGTH}
              onSave={(name) => {
                onRename(name);
                setIsRenaming(false);
              }}
              onCancel={() => setIsRenaming(false)}
            />
          </div>
        ) : (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className={cn(navRowClass, "flex-1 gap-2")}
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200",
                isOpen && "rotate-90",
              )}
            />
            <FolderIcon className="size-4 shrink-0 fill-current text-fg-muted" aria-hidden="true" />
            <span className="truncate">{folder.name}</span>
            <span className="ml-auto text-xs text-fg-subtle">{count}</span>
          </button>
        )}
        {!isRenaming && (
          <Menu
            label={`Options for folder ${folder.name}`}
            items={[
              { label: "New chat here", icon: SquarePen, onSelect: onNewChat },
              { label: "Notes, tasks and folder", icon: NotebookPen, onSelect: onOpenNotes },
              { label: "Project settings…", icon: Settings2, onSelect: onOpenProject },
              { label: "Rename", icon: Pencil, onSelect: () => setIsRenaming(true) },
              { label: "Delete folder", icon: Trash2, onSelect: onDelete, tone: "danger" },
            ]}
            className="mr-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
          />
        )}
      </div>
      {isOpen && <ul className="ml-4 space-y-0.5 border-l border-border pl-1">{props.children}</ul>}
    </li>
  );
}
