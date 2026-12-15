// DTO types that mirror backend/app/schemas. Keep both sides in sync.

/** GET /api/health */
export type HealthResponse = {
  ok: boolean;
  ollama: boolean;
};
