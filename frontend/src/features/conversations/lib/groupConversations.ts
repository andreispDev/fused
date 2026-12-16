import type { Conversation, Folder } from "../../../shared/types/api";

export type FolderGroup = { folder: Folder; conversations: Conversation[] };

export type SidebarGroups = {
  pinned: Conversation[];
  folders: FolderGroup[];
  recent: Conversation[];
};

/** Pinned chats first (wherever they live), then each folder's chats, then the rest. */
export function groupConversations(
  conversations: Conversation[],
  folders: Folder[],
): SidebarGroups {
  const known = new Set(folders.map((folder) => folder.id));
  const unpinned = conversations.filter((c) => !c.pinned);
  return {
    pinned: conversations.filter((c) => c.pinned),
    folders: folders.map((folder) => ({
      folder,
      conversations: unpinned.filter((c) => c.folder_id === folder.id),
    })),
    // A chat whose folder isn't loaded yet still shows up somewhere.
    recent: unpinned.filter((c) => c.folder_id === null || !known.has(c.folder_id)),
  };
}
