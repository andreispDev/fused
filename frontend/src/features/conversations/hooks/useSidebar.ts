import { useState } from "react";
import { useWorkspace } from "../../../shared/lib/workspaceStore";
import type { Conversation } from "../../../shared/types/api";
import { useActiveConversation } from "../activeConversationStore";
import { groupConversations } from "../lib/groupConversations";
import {
  useConversationList,
  useDeleteConversation,
  useUpdateConversation,
} from "./useConversations";
import { useFolderActions, useFolderList } from "./useFolders";
import { useCreateConversation } from "./useConversations";

/** Everything the sidebar shows and does: grouped chats, folders and their actions. */
export function useSidebar() {
  const { data: conversations = [], isPending } = useConversationList();
  const { data: folders = [] } = useFolderList();
  const { activeId, setActiveId: pickChat } = useActiveConversation();
  const show = useWorkspace((state) => state.show);
  // Opening a chat (or a new one) brings the chat back into the middle column.
  const setActiveId = (id: string | null) => {
    pickChat(id);
    show({ kind: "chat" });
  };
  const update = useUpdateConversation();
  const deletion = useDeleteConversation();
  const folderActions = useFolderActions();
  const [moving, setMoving] = useState<Conversation | null>(null);
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const { mutateAsync: create } = useCreateConversation();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [isProjectOpen, setIsProjectOpen] = useState(false);

  return {
    groups: groupConversations(conversations, folders),
    folders,
    isEmpty: !isPending && conversations.length === 0,
    activeId,
    openChat: setActiveId,
    newChat: () => setActiveId(null),
    rowActions: (conversation: Conversation) => ({
      onSelect: () => setActiveId(conversation.id),
      onRename: (title: string) => update(conversation.id, { title }),
      onTogglePin: () => update(conversation.id, { pinned: !conversation.pinned }),
      onMove: () => {
        setMoving(conversation);
        setIsMoveOpen(true);
      },
      onDelete: () => deletion.ask(conversation),
    }),
    deletion,
    move: {
      conversation: moving,
      isOpen: isMoveOpen,
      close: () => setIsMoveOpen(false),
      to: (folderId: string | null) => {
        if (moving) update(moving.id, { folder_id: folderId });
        setIsMoveOpen(false);
      },
    },
    folderActions,
    /** A new chat inside the folder: saved now, so it starts with the project's role. */
    newChatIn: async (folderId: string) => setActiveId((await create(folderId)).id),
    openNotes: (folderId: string) => show({ kind: "project", projectId: folderId }),
    project: {
      folder: folders.find((folder) => folder.id === projectId) ?? null,
      isOpen: isProjectOpen,
      open: (folderId: string) => {
        setProjectId(folderId);
        setIsProjectOpen(true);
      },
      close: () => setIsProjectOpen(false),
      refresh: folderActions.refresh,
    },
    newFolder: {
      isAdding: isAddingFolder,
      start: () => setIsAddingFolder(true),
      cancel: () => setIsAddingFolder(false),
      save: (name: string) => {
        folderActions.create(name);
        setIsAddingFolder(false);
      },
    },
  };
}
