import { deleteResource, getJson, postNoContent, sendJson } from "../../shared/lib/http";
import type { ChangeSet, FileChange, FolderFile, LinkedFolder } from "../../shared/types/api";

const workspace = (id: string) => `/folders/${encodeURIComponent(id)}/workspace`;
const change = (id: string) => `/changes/${encodeURIComponent(id)}`;

/** GET /api/folders/{id}/workspace: null while no folder is linked. */
export function getLinkedFolder(projectId: string): Promise<LinkedFolder | null> {
  return getJson<LinkedFolder | null>(workspace(projectId));
}

/** PUT /api/folders/{id}/workspace: link a folder; it is read in the background. */
export function linkFolder(projectId: string, path: string): Promise<LinkedFolder> {
  return sendJson<LinkedFolder>("PUT", workspace(projectId), { path });
}

/** POST /api/folders/{id}/workspace/sync: read new and changed files again. */
export function syncFolder(projectId: string): Promise<void> {
  return postNoContent(`${workspace(projectId)}/sync`, {});
}

/** DELETE /api/folders/{id}/workspace: forget the folder (nothing on disk is deleted). */
export function unlinkFolder(projectId: string): Promise<void> {
  return deleteResource(workspace(projectId));
}

/** GET /api/folders/{id}/workspace/files */
export function listFolderFiles(projectId: string): Promise<FolderFile[]> {
  return getJson<FolderFile[]>(`${workspace(projectId)}/files`);
}

/** GET /api/folders/{id}/changes: newest first. */
export function listChangeSets(projectId: string): Promise<ChangeSet[]> {
  return getJson<ChangeSet[]>(`/folders/${encodeURIComponent(projectId)}/changes`);
}

/** POST /api/folders/{id}/changes: the local model proposes edits; nothing is written yet. */
export function proposeChanges(projectId: string, request: string, files: string[]) {
  return sendJson<ChangeSet>("POST", `/folders/${encodeURIComponent(projectId)}/changes`, {
    request,
    files,
  });
}

export type ChangeAction = "apply" | "reject" | "undo";

/** POST /api/changes/{id}/apply | reject | undo */
export function actOnChange(changeId: string, action: ChangeAction): Promise<FileChange> {
  return sendJson<FileChange>("POST", `${change(changeId)}/${action}`, {});
}
