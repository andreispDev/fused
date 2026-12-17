import { deleteResource, getJson, sendJson } from "../../shared/lib/http";
import type {
  Conversation,
  ConversationDetail,
  ConversationUpdate,
  Folder,
} from "../../shared/types/api";

const conversationPath = (id: string) => `/conversations/${encodeURIComponent(id)}`;
const folderPath = (id: string) => `/folders/${encodeURIComponent(id)}`;

/** GET /api/conversations */
export function listConversations(): Promise<Conversation[]> {
  return getJson<Conversation[]>("/conversations");
}

/** GET /api/conversations/{id} */
export function getConversation(id: string): Promise<ConversationDetail> {
  return getJson<ConversationDetail>(conversationPath(id));
}

/** POST /api/conversations (inside a project: it starts with the project's default role). */
export function createConversation(folderId: string | null = null): Promise<Conversation> {
  return sendJson<Conversation>("POST", "/conversations", { title: null, folder_id: folderId });
}

/** PATCH /api/conversations/{id}: rename, pin, or move to a folder. */
export function updateConversation(id: string, changes: ConversationUpdate): Promise<Conversation> {
  return sendJson<Conversation>("PATCH", conversationPath(id), changes);
}

/** DELETE /api/conversations/{id} */
export function deleteConversation(id: string): Promise<void> {
  return deleteResource(conversationPath(id));
}

/** GET /api/folders */
export function listFolders(): Promise<Folder[]> {
  return getJson<Folder[]>("/folders");
}

/** POST /api/folders */
export function createFolder(name: string): Promise<Folder> {
  return sendJson<Folder>("POST", "/folders", { name });
}

/** PATCH /api/folders/{id} */
export function renameFolder(id: string, name: string): Promise<Folder> {
  return sendJson<Folder>("PATCH", folderPath(id), { name });
}

/** DELETE /api/folders/{id}: its chats move back to the main list. */
export function deleteFolder(id: string): Promise<void> {
  return deleteResource(folderPath(id));
}
