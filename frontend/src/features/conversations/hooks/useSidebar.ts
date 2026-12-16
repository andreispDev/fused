import { useState } from "react";
import type { Conversation } from "../../../shared/types/api";
import { useActiveConversation } from "../activeConversationStore";
import { groupConversations } from "../lib/groupConversations";
import {
  useConversationList,
  useDeleteConversation,
  useUpdateConversation,
} from "./useConversations";
import { useFolderActions, useFolderList } from "./useFolders";

/** Everything the sidebar shows and does: grouped chats, folders and their actions. */
export function useSidebar() {
  const { data: conversations = [], isPending } = useConversationList();
  const { data: folders = [] } = useFolderList();
  const { activeId, setActiveId } = useActiveConversation();
  const update = useUpdateConversation();
  const deletion = useDeleteConversation();
  const folderActions = useFolderActions();
  const [moving, setMoving] = useState<Conversation | null>(null);
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [isAddingFolder, setIsAddingFolder] = useState(false);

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
