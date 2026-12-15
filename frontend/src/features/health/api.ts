import { getJson } from "../../shared/lib/http";
import type { HealthResponse } from "../../shared/types/api";

/** GET /api/health */
export function fetchHealth(): Promise<HealthResponse> {
  return getJson<HealthResponse>("/health");
}
