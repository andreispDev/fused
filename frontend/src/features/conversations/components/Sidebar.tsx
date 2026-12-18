import { FolderPlus, SquarePen } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../shared/components/Button";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { IconButton } from "../../../shared/components/IconButton";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { toolbarClass } from "../../../shared/lib/ui";
import type { Conversation } from "../../../shared/types/api";
import { AppLogo } from "../../../shared/components/AppLogo";
import { useSidebar } from "../hooks/useSidebar";
import { MAX_FOLDER_NAME_LENGTH } from "../limits";
import { ConversationItem } from "./ConversationItem";
import { FolderSection } from "./FolderSection";
import { ProjectDialog } from "../../projects";
import { MoveToFolderDialog } from "./MoveToFolderDialog";

type Props = { footer?: ReactNode };

/** App name, new chat, pinned chats, folders, the rest of the history, and a footer slot. */
export function Sidebar({ footer }: Props) {
  const sidebar = useSidebar();
  const { groups, folderActions, newFolder, deletion, move } = sidebar;
  const rows = (conversations: Conversation[]) =>
    conversations.map((conversation) => (
      <ConversationItem
        key={conversation.id}
        conversation={conversation}
        isActive={conversation.id === sidebar.activeId}
        {...sidebar.rowActions(conversation)}
      />
    ));

  return (
    <nav
      aria-label="Conversations"
      className="sidebar flex w-[17vw] min-w-52 shrink-0 flex-col border-r border-border"
    >
      <div className={toolbarClass}>
        <AppLogo className="size-5" />
        <span className="truncate text-sm font-semibold tracking-tight">Train of Thoughts</span>
      </div>
      <div className="p-3">
        <Button variant="secondary" className="w-full justify-center" onClick={sidebar.newChat}>
          <SquarePen className="size-4" aria-hidden="true" />
          New chat
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {groups.pinned.length > 0 && (
          <Section title="Pinned">
            <ul className="stagger space-y-0.5">{rows(groups.pinned)}</ul>
          </Section>
        )}
        <Section
          title="Folders"
          action={
            <IconButton icon={FolderPlus} label="New folder" size="sm" onClick={newFolder.start} />
          }
        >
          <ul className="stagger space-y-0.5">
            {newFolder.isAdding && (
              <li className="px-1 py-0.5">
                <InlineNameInput
                  initial=""
                  label="New folder name"
                  maxLength={MAX_FOLDER_NAME_LENGTH}
                  onSave={newFolder.save}
                  onCancel={newFolder.cancel}
                />
              </li>
            )}
            {groups.folders.map(({ folder, conversations }) => (
              <FolderSection
                key={folder.id}
                folder={folder}
                count={conversations.length}
                onRename={(name) => folderActions.rename(folder.id, name)}
                onDelete={() => folderActions.deletion.ask(folder)}
                onNewChat={() => void sidebar.newChatIn(folder.id)}
                onOpenProject={() => sidebar.project.open(folder.id)}
                onOpenNotes={() => sidebar.openNotes(folder.id)}
              >
                {rows(conversations)}
              </FolderSection>
            ))}
          </ul>
        </Section>
        <Section title="Recent">
          {sidebar.isEmpty && (
            <p className="animate-fade px-2.5 text-sm text-fg-subtle">No chats yet.</p>
          )}
          <ul className="stagger space-y-0.5">{rows(groups.recent)}</ul>
        </Section>
      </div>
      {footer && <div className="flex flex-col gap-0.5 border-t border-border p-3">{footer}</div>}
      <ConfirmDialog
        title="Delete chat?"
        message={`"${deletion.target?.title ?? ""}" and its messages and file will be deleted. This can't be undone.`}
        isOpen={deletion.isOpen}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
      />
      <ConfirmDialog
        title="Delete folder?"
        message={`The folder "${folderActions.deletion.target?.name ?? ""}" will be deleted, with what it remembers and its shared files. Its chats are kept and move back to Recent.`}
        confirmLabel="Delete folder"
        isOpen={folderActions.deletion.isOpen}
        onConfirm={folderActions.deletion.confirm}
        onCancel={folderActions.deletion.cancel}
      />
      <ProjectDialog
        folder={sidebar.project.folder}
        isOpen={sidebar.project.isOpen}
        onClose={sidebar.project.close}
        onSaved={sidebar.project.refresh}
        onOpenChat={(id) => {
          sidebar.openChat(id);
          sidebar.project.close();
        }}
      />
      <MoveToFolderDialog
        conversation={move.conversation}
        isOpen={move.isOpen}
        folders={sidebar.folders}
        onMove={move.to}
        onClose={move.close}
      />
    </nav>
  );
}

type SectionProps = { title: string; action?: ReactNode; children: ReactNode };

function Section({ title, action, children }: SectionProps) {
  return (
    <section className="mb-4">
      <div className="flex h-7 items-center justify-between pr-0.5 pl-2.5">
        <h2 className="text-xs font-medium text-fg-subtle">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
