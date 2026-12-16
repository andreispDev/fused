import { deleteResource, getJson, sendJson } from "../../shared/lib/http";
import type {
  CloudKeyStatus,
  MemoryOut,
  ModelsResponse,
  ReindexResult,
  SettingsUpdate,
  UserSettings,
} from "../../shared/types/api";

/** GET /api/settings */
export function getSettings(): Promise<UserSettings> {
  return getJson<UserSettings>("/settings");
}

/** PUT /api/settings (partial update) */
export function updateSettings(changes: SettingsUpdate): Promise<UserSettings> {
  return sendJson<UserSettings>("PUT", "/settings", changes);
}

/** GET /api/models */
export function listModels(): Promise<ModelsResponse> {
  return getJson<ModelsResponse>("/models");
}

/** DELETE /api/conversations: every chat and its messages. */
export function deleteAllConversations(): Promise<void> {
  return deleteResource("/conversations");
}

/** DELETE /api/files: every upload and its index. */
export function deleteAllFiles(): Promise<void> {
  return deleteResource("/files");
}

/** POST /api/files/reindex (after the chunk size or embedding model changed). */
export function reindexFiles(): Promise<ReindexResult> {
  return sendJson<ReindexResult>("POST", "/files/reindex", {});
}

/** GET /api/cloud-key */
export function getCloudKey(): Promise<CloudKeyStatus> {
  return getJson<CloudKeyStatus>("/cloud-key");
}

/** PUT /api/cloud-key */
export function saveCloudKey(api_key: string): Promise<CloudKeyStatus> {
  return sendJson<CloudKeyStatus>("PUT", "/cloud-key", { api_key });
}

/** DELETE /api/cloud-key */
export function removeCloudKey(): Promise<void> {
  return deleteResource("/cloud-key");
}

/** GET /api/memory */
export function getMemory(): Promise<MemoryOut> {
  return getJson<MemoryOut>("/memory");
}

/** DELETE /api/memory/{index}: forget one fact. */
export function forgetFact(index: number): Promise<void> {
  return deleteResource(`/memory/${index}`);
}

/** DELETE /api/memory: forget every fact. */
export function forgetAllFacts(): Promise<void> {
  return deleteResource("/memory");
}
