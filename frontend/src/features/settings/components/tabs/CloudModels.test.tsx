import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CloudModels } from "./CloudModels";

type Routes = { cloudOn: boolean; ending: string | null };

/** A fake backend: settings, the key status, and PUT /api/cloud-key. */
function renderPanel({ cloudOn, ending }: Routes) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith("/settings"))
      return Promise.resolve(Response.json({ model: { cloud_models: cloudOn } }));
    if (init?.method === "PUT")
      return Promise.resolve(Response.json({ saved: true, ending: "WXYZ" }));
    return Promise.resolve(Response.json({ saved: ending !== null, ending }));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CloudModels cloudError={null} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("CloudModels", () => {
  it("hides the key field while Claude models are off", async () => {
    renderPanel({ cloudOn: false, ending: null });

    expect(await screen.findByRole("switch", { name: "Allow Claude models" })).not.toBeChecked();
    expect(screen.queryByLabelText("Anthropic API key")).toBeNull();
  });

  it("shows only the end of a saved key", async () => {
    renderPanel({ cloudOn: true, ending: "abcd" });

    const field = await screen.findByLabelText("Anthropic API key");
    expect(await screen.findByPlaceholderText("Saved: …abcd")).toBe(field);
    expect(field).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("saves a pasted key and clears the field", async () => {
    const fetchMock = renderPanel({ cloudOn: true, ending: null });
    const field = await screen.findByLabelText("Anthropic API key");

    fireEvent.change(field, { target: { value: "sk-ant-test-key-1234567890" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(field).toHaveValue(""));

    const put = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(JSON.parse(String(put?.[1]?.body))).toEqual({ api_key: "sk-ant-test-key-1234567890" });
  });
});
