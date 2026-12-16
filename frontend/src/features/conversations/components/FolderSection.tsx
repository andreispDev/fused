import { ChevronRight, Folder as FolderIcon, Pencil, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { Menu } from "../../../shared/components/Menu";
import { cn } from "../../../shared/lib/cn";
import type { Folder } from "../../../shared/types/api";
import { MAX_FOLDER_NAME_LENGTH } from "../limits";

type Props = {
  folder: Folder;
  count: number;
  onRename: (name: string) => void;
  onDelete: () => void;
  children: ReactNode;
};

/** A folder heading that opens and closes its list of chats. */
export function FolderSection({ folder, count, onRename, onDelete, children }: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const [isRenaming, setIsRenaming] = useState(false);
  return (
    <li className="group/folder">
      <div className="group flex items-center rounded-[8px] text-fg-muted transition-colors hover:bg-muted hover:text-fg">
        {isRenaming ? (
          <div className="flex h-9 flex-1 items-center px-1">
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
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[8px] px-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronRight
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200",
                isOpen && "rotate-90",
              )}
            />
            <FolderIcon
              className="size-4 shrink-0 fill-primary/15 text-primary"
              aria-hidden="true"
            />
            <span className="truncate">{folder.name}</span>
            <span className="ml-auto text-xs text-fg-subtle">{count}</span>
          </button>
        )}
        {!isRenaming && (
          <Menu
            label={`Options for folder ${folder.name}`}
            items={[
              { label: "Rename", icon: Pencil, onSelect: () => setIsRenaming(true) },
              { label: "Delete folder", icon: Trash2, onSelect: onDelete, tone: "danger" },
            ]}
            className="mr-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
          />
        )}
      </div>
      {isOpen && <ul className="ml-4 space-y-0.5 border-l border-border pl-1">{children}</ul>}
    </li>
  );
}
