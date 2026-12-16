import { Check, Folder as FolderIcon, Inbox } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Dialog } from "../../../shared/components/Dialog";
import { cn } from "../../../shared/lib/cn";
import type { Conversation, Folder } from "../../../shared/types/api";

type Props = {
  conversation: Conversation | null;
  isOpen: boolean;
  folders: Folder[];
  onMove: (folderId: string | null) => void;
  onClose: () => void;
};

/** Pick the folder a chat lives in, or none. */
export function MoveToFolderDialog({ conversation, isOpen, folders, onMove, onClose }: Props) {
  const current = conversation?.folder_id ?? null;
  return (
    <Dialog title="Move to folder" isOpen={isOpen} onClose={onClose}>
      <p className="mb-3 truncate text-sm text-fg-muted">{conversation?.title}</p>
      <ul className="flex max-h-72 flex-col gap-0.5 overflow-y-auto">
        <FolderChoice
          icon={Inbox}
          label="No folder"
          isCurrent={current === null}
          onClick={() => onMove(null)}
        />
        {folders.map((folder) => (
          <FolderChoice
            key={folder.id}
            icon={FolderIcon}
            label={folder.name}
            isCurrent={current === folder.id}
            onClick={() => onMove(folder.id)}
          />
        ))}
      </ul>
      {folders.length === 0 && (
        <p className="mt-3 text-xs text-fg-subtle">
          No folders yet. Make one with the + next to “Folders” in the sidebar.
        </p>
      )}
    </Dialog>
  );
}

type ChoiceProps = { icon: LucideIcon; label: string; isCurrent: boolean; onClick: () => void };

function FolderChoice({ icon: Icon, label, isCurrent, onClick }: ChoiceProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={isCurrent ? "true" : undefined}
        className={cn(
          "flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
          isCurrent && "bg-muted",
        )}
      >
        <Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        <span className="flex-1 truncate">{label}</span>
        {isCurrent && (
          <Check className="size-4 shrink-0 text-success" aria-label="Current folder" />
        )}
      </button>
    </li>
  );
}
