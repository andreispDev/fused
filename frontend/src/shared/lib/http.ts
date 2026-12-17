const API_BASE = "/api";
const NETWORK_ERROR_MESSAGE = "Can't reach the Train of Thoughts server. Is the backend running?";
const JSON_HEADERS = { "Content-Type": "application/json" };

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

/** True when a request was cancelled on purpose (e.g. the Stop button). */
export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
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

async function send(path: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError(0, "network_error", NETWORK_ERROR_MESSAGE);
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

/** GET a backend path (e.g. "/health") and return its JSON. Throws ApiError. */
export async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await send(path, { ...init, method: "GET" });
  return (await response.json()) as T;
}

/** POST, PUT or PATCH a JSON body and return the JSON response. `signal` cancels the request. */
export async function sendJson<T>(
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const init = { method, headers: JSON_HEADERS, body: JSON.stringify(body), signal };
  const response = await send(path, init);
  return (await response.json()) as T;
}

/** POST a JSON body to an endpoint that answers 204 (no content). */
export async function postNoContent(path: string, body: unknown): Promise<void> {
  await send(path, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
}

/** POST a multipart form (file uploads); the browser sets the boundary header. */
export async function postForm<T>(path: string, form: FormData): Promise<T> {
  const response = await send(path, { method: "POST", body: form });
  return (await response.json()) as T;
}

/** A file the backend made (Word, Excel), with the name it suggests. */
export type MadeFile = { blob: Blob; filename: string };

function filenameOf(response: Response, fallback: string): string {
  const header = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  return encoded ? decodeURIComponent(encoded) : fallback;
}

/** POST a JSON body to an endpoint that answers with a file. */
export async function postForFile(
  path: string,
  body: unknown,
  fallback: string,
): Promise<MadeFile> {
  const init = { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) };
  const response = await send(path, init);
  return { blob: await response.blob(), filename: filenameOf(response, fallback) };
}

/** DELETE a resource. */
export async function deleteResource(path: string): Promise<void> {
  await send(path, { method: "DELETE" });
}

/** POST a JSON body and return the raw response stream (for server-sent events). */
export async function postForStream(
  path: string,
  body: unknown,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const response = await send(path, {
    method: "POST",
    headers: { ...JSON_HEADERS, Accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.body) throw new ApiError(0, "empty_stream", "The server sent an empty response.");
  return response.body;
}
