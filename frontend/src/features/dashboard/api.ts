import { getJson } from "../../shared/lib/http";
import type { SystemStatus, UsageStats } from "../../shared/types/api";

/** GET /api/dashboard/usage */
export function fetchUsage(): Promise<UsageStats> {
  return getJson<UsageStats>("/dashboard/usage");
}

/** GET /api/dashboard/system */
export function fetchSystemStatus(): Promise<SystemStatus> {
  return getJson<SystemStatus>("/dashboard/system");
}
