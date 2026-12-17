import { deleteResource, getJson, postForm, sendJson } from "../../shared/lib/http";
import type {
  FileInfo,
  Folder,
  MemoryFact,
  ProjectSettings,
  UploadResponse,
} from "../../shared/types/api";

const project = (id: string) => `/folders/${encodeURIComponent(id)}`;

/** PUT /api/folders/{id}/project: instructions and the default role of new chats. */
export function saveProject(id: string, settings: ProjectSettings): Promise<Folder> {
  return sendJson<Folder>("PUT", `${project(id)}/project`, settings);
}

/** GET /api/folders/{id}/memory */
export function listFacts(id: string): Promise<MemoryFact[]> {
  return getJson<MemoryFact[]>(`${project(id)}/memory`);
}

/** POST /api/folders/{id}/memory: a fact the user types. */
export function addFact(id: string, text: string): Promise<MemoryFact> {
  return sendJson<MemoryFact>("POST", `${project(id)}/memory`, { text });
}

type FactChange = { text?: string; pinned?: boolean };

/** PATCH /api/folders/{id}/memory/{fact_id}: new text, or pin / unpin. */
export function changeFact(id: string, factId: string, change: FactChange): Promise<MemoryFact> {
  return sendJson<MemoryFact>(
    "PATCH",
    `${project(id)}/memory/${encodeURIComponent(factId)}`,
    change,
  );
}

/** DELETE /api/folders/{id}/memory/{fact_id} */
export function forgetFact(id: string, factId: string): Promise<void> {
  return deleteResource(`${project(id)}/memory/${encodeURIComponent(factId)}`);
}

/** GET /api/folders/{id}/files: files shared with the project's Reader chats. */
export function listProjectFiles(id: string): Promise<FileInfo[]> {
  return getJson<FileInfo[]>(`${project(id)}/files`);
}

/** POST /api/folders/{id}/files: share a file; it is read in the background. */
export function uploadProjectFile(id: string, file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append("file", file);
  return postForm<UploadResponse>(`${project(id)}/files`, form);
}

/** DELETE /api/folders/{id}/files/{file_id} */
export function removeProjectFile(id: string, fileId: string): Promise<void> {
  return deleteResource(`${project(id)}/files/${encodeURIComponent(fileId)}`);
}
