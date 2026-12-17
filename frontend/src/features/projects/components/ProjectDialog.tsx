import { Brain, FileText, ScrollText, UserRound } from "lucide-react";
import { Dialog } from "../../../shared/components/Dialog";
import { Select } from "../../../shared/components/Select";
import { Tabs } from "../../../shared/components/Tabs";
import { TextArea } from "../../../shared/components/TextArea";
import type { Folder, ProjectSettings } from "../../../shared/types/api";
import { MAX_INSTRUCTIONS_LENGTH, ROLE_DESCRIPTIONS, roleOf, useRoleList } from "../../roles";
import { useSaveProject } from "../hooks/useProject";
import { ProjectFilesTab } from "./ProjectFilesTab";
import { ProjectMemoryTab } from "./ProjectMemoryTab";

type Props = {
  folder: Folder | null;
  isOpen: boolean;
  onClose: () => void;
  /** Refreshes the folder list after a change. */
  onSaved: () => void;
  /** Opens a chat (the one a fact was learned in) and closes this window. */
  onOpenChat: (conversationId: string) => void;
};

/** A folder as a project: instructions, memory, shared files and the role of new chats. */
export function ProjectDialog({ folder, isOpen, onClose, onSaved, onOpenChat }: Props) {
  return (
    <Dialog
      title={folder ? `Project: ${folder.name}` : "Project"}
      isOpen={isOpen}
      onClose={onClose}
      size="wide"
    >
      {folder && <ProjectTabs folder={folder} onSaved={onSaved} onOpenChat={onOpenChat} />}
    </Dialog>
  );
}

type TabsProps = Pick<Props, "onSaved" | "onOpenChat"> & { folder: Folder };

function ProjectTabs({ folder, onSaved, onOpenChat }: TabsProps) {
  const { save, error } = useSaveProject(folder.id, onSaved);
  const roles = useRoleList().data ?? [];
  const current: ProjectSettings = {
    instructions: folder.instructions,
    default_role_id: folder.default_role_id,
  };
  const defaultRole = roleOf(roles, folder.default_role_id);
  return (
    <div className="flex min-h-80 flex-col gap-3">
      <Tabs
        label="Project settings"
        tabs={[
          {
            id: "instructions",
            icon: ScrollText,
            label: "Instructions",
            content: (
              <TextArea
                key={folder.instructions}
                label="What this project is for"
                value={folder.instructions}
                rows={7}
                maxLength={MAX_INSTRUCTIONS_LENGTH}
                placeholder="For example: Notes about my basketball friends. Answer casually."
                hint="Sent with every message of every chat in this folder. Saves when you click away."
                onCommit={(instructions) => save({ ...current, instructions })}
              />
            ),
          },
          {
            id: "memory",
            icon: Brain,
            label: "Memory",
            content: <ProjectMemoryTab folderId={folder.id} onOpenChat={onOpenChat} />,
          },
          {
            id: "files",
            icon: FileText,
            label: "Files",
            content: <ProjectFilesTab folderId={folder.id} />,
          },
          {
            id: "role",
            icon: UserRound,
            label: "Role",
            content: (
              <Select
                label="Role of new chats"
                value={defaultRole?.id ?? "tutor"}
                options={roles.map((role) => ({ value: role.id, label: role.name }))}
                hint={`${defaultRole ? ROLE_DESCRIPTIONS[defaultRole.base] : ""} Chats already in the folder keep their role.`}
                onChange={(roleId) => save({ ...current, default_role_id: roleId })}
              />
            ),
          },
        ]}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
