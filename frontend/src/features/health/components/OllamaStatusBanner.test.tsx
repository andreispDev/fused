import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OllamaStatusBanner } from "./OllamaStatusBanner";

function renderWithHealth(response: Response | Error) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response))),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <OllamaStatusBanner />
    </QueryClientProvider>,
  );
}

describe("OllamaStatusBanner", () => {
  it("warns when the backend is up but Ollama is not", async () => {
    renderWithHealth(Response.json({ ok: true, ollama: false }));

    expect(await screen.findByRole("status")).toHaveTextContent("Ollama is not running");
  });

  it("shows an error when the backend cannot be reached", async () => {
    renderWithHealth(new TypeError("Failed to fetch"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach the backend");
  });

  it("shows nothing when everything is up", async () => {
    const { container } = renderWithHealth(Response.json({ ok: true, ollama: true }));

    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
