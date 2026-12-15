import { describe, expect, it, vi } from "vitest";
import { ApiError, getJson } from "./http";

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("getJson", () => {
  it("prefixes /api and returns the JSON body", async () => {
    const fetchMock = stubFetch(Response.json({ ok: true, ollama: true }));

    await expect(getJson("/health")).resolves.toEqual({ ok: true, ollama: true });
    expect(fetchMock).toHaveBeenCalledWith("/api/health", { method: "GET" });
  });

  it("turns a backend error body into an ApiError with its code and message", async () => {
    stubFetch(
      Response.json({ error: "ollama_unavailable", message: "Start Ollama" }, { status: 503 }),
    );

    const error = await getJson("/health").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 503,
      code: "ollama_unavailable",
      message: "Start Ollama",
    });
  });

  it("turns a network failure into a friendly ApiError", async () => {
    stubFetch(new TypeError("Failed to fetch"));

    await expect(getJson("/health")).rejects.toMatchObject({ status: 0, code: "network_error" });
  });
});
