import { deleteResource, getJson, postForm } from "../../shared/lib/http";
import type { FileInfo, UploadResponse } from "../../shared/types/api";

/** POST /api/files/upload: indexing then runs in the background. */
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

/** DELETE /api/conversations/{id}/file: back to General mode. */
export function detachFile(conversationId: string): Promise<void> {
  return deleteResource(`/conversations/${encodeURIComponent(conversationId)}/file`);
}
