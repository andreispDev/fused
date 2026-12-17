import { deleteResource, getJson, postForm } from "../../shared/lib/http";
import type { FileInfo, UploadResponse } from "../../shared/types/api";

function chatFiles(conversationId: string) {
  return `/conversations/${encodeURIComponent(conversationId)}/files`;
}

/** POST /api/files/upload: adds the file to the chat; it is read in the background. */
export function uploadFile(conversationId: string, file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append("conversation_id", conversationId);
  form.append("file", file);
  return postForm<UploadResponse>("/files/upload", form);
}

/** GET /api/files/{id}: status, page and chunk counts. */
export function getFile(id: string): Promise<FileInfo> {
  return getJson<FileInfo>(`/files/${encodeURIComponent(id)}`);
}

/** DELETE /api/conversations/{id}/files/{file_id}: remove one file from the chat. */
export function removeFile(conversationId: string, fileId: string): Promise<void> {
  return deleteResource(`${chatFiles(conversationId)}/${encodeURIComponent(fileId)}`);
}

/** DELETE /api/conversations/{id}/files: remove every file, back to General mode. */
export function removeAllFiles(conversationId: string): Promise<void> {
  return deleteResource(chatFiles(conversationId));
}
