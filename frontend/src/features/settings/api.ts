import { getJson, sendJson } from "../../shared/lib/http";
import type { ModelsResponse, SettingsUpdate, UserSettings } from "../../shared/types/api";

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
