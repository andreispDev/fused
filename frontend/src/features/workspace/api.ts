import { deleteResource, getJson, postNoContent, sendJson } from "../../shared/lib/http";
import type {
  ChangeSet,
  FileChange,
  FolderFile,
  LinkedFolder,
  Scan,
  Scanners,
} from "../../shared/types/api";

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

/** GET /api/scanners: which scanners can run, and what each one still needs. */
export function getScanners(): Promise<Scanners> {
  return getJson<Scanners>("/scanners");
}

/** POST /api/scanners/install: download gitleaks and OSV-Scanner (checksums checked). */
export function installScanners(): Promise<Scanners> {
  return sendJson<Scanners>("POST", "/scanners/install", {});
}

/** POST /api/folders/{id}/security-data: download rules and vulnerability lists. */
export function updateSecurityData(projectId: string): Promise<Scanners> {
  return sendJson<Scanners>("POST", `/folders/${encodeURIComponent(projectId)}/security-data`, {});
}

/** POST /api/folders/{id}/scans: start a scan (it runs in the background). */
export function startScan(projectId: string): Promise<Scan> {
  return sendJson<Scan>("POST", `/folders/${encodeURIComponent(projectId)}/scans`, {});
}

/** GET /api/folders/{id}/scans/latest: null if the folder was never scanned. */
export function getLatestScan(projectId: string): Promise<Scan | null> {
  return getJson<Scan | null>(`/folders/${encodeURIComponent(projectId)}/scans/latest`);
}

/** POST /api/scans/{id}/stop: stop explaining; the problems found stay. */
export function stopExplaining(scanId: string): Promise<void> {
  return postNoContent(`/scans/${encodeURIComponent(scanId)}/stop`, {});
}

/** POST /api/findings/{id}/fix: propose a change set for the problem (nothing is written). */
export function fixFinding(findingId: string): Promise<ChangeSet> {
  return sendJson<ChangeSet>("POST", `/findings/${encodeURIComponent(findingId)}/fix`, {});
}
