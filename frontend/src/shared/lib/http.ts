const API_BASE = "/api";
const NETWORK_ERROR_MESSAGE = "Can't reach the Train of Thoughts server. Is the backend running?";

/** An error from the backend, with the code and message from its JSON body. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type ErrorBody = { error?: string; message?: string };

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  return new ApiError(
    response.status,
    body.error ?? "http_error",
    body.message ?? `Request failed (${response.status})`,
  );
}

/** GET a backend path (e.g. "/health") and return its JSON. Throws ApiError. */
export async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, method: "GET" });
  } catch {
    throw new ApiError(0, "network_error", NETWORK_ERROR_MESSAGE);
  }
  if (!response.ok) throw await toApiError(response);
  return (await response.json()) as T;
}
