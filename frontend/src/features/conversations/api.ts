import { deleteResource, getJson, sendJson } from "../../shared/lib/http";
import type { Conversation, ConversationDetail } from "../../shared/types/api";

/** GET /api/conversations */
export function listConversations(): Promise<Conversation[]> {
  return getJson<Conversation[]>("/conversations");
}

/** GET /api/conversations/{id} */
export function getConversation(id: string): Promise<ConversationDetail> {
  return getJson<ConversationDetail>(`/conversations/${encodeURIComponent(id)}`);
}

/** POST /api/conversations */
export function createConversation(title?: string): Promise<Conversation> {
  return sendJson<Conversation>("POST", "/conversations", { title: title ?? null });
}

/** DELETE /api/conversations/{id} */
export function deleteConversation(id: string): Promise<void> {
  return deleteResource(`/conversations/${encodeURIComponent(id)}`);
}
