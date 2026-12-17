import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MemoryFact } from "../../../shared/types/api";
import { ProjectMemoryTab } from "./ProjectMemoryTab";

const fact: MemoryFact = {
  id: "m1",
  text: "James Yap is the user's friend.",
  pinned: false,
  source_conversation_id: "c1",
  created_at: "2026-01-01T00:00:00Z",
};

function renderTab(facts: MemoryFact[]) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith("/settings"))
      return Promise.resolve(Response.json({ model: { remember_me: true } }));
    if (init?.method === "POST") return Promise.resolve(Response.json(fact, { status: 201 }));
    if (init?.method === "PATCH") return Promise.resolve(Response.json({ ...fact, pinned: true }));
    return Promise.resolve(Response.json(facts));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ProjectMemoryTab folderId="f1" onOpenChat={() => undefined} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

const sent = (fetchMock: ReturnType<typeof renderTab>, method: string) =>
  fetchMock.mock.calls.find(([, init]) => init?.method === method);

afterEach(() => vi.unstubAllGlobals());

describe("ProjectMemoryTab", () => {
  it("adds a fact the user types", async () => {
    const fetchMock = renderTab([]);

    fireEvent.change(screen.getByRole("textbox", { name: "New fact" }), {
      target: { value: "The exam is on 3 March." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await vi.waitFor(() => {
      const post = sent(fetchMock, "POST");
      expect(post?.[0]).toMatch(/\/folders\/f1\/memory$/);
      expect(JSON.parse(String(post?.[1]?.body))).toEqual({ text: "The exam is on 3 March." });
    });
  });

  it("pins a remembered fact", async () => {
    const fetchMock = renderTab([fact]);

    fireEvent.click(await screen.findByRole("button", { name: `Pin: ${fact.text}` }));

    await vi.waitFor(() => {
      const patch = sent(fetchMock, "PATCH");
      expect(patch?.[0]).toMatch(/\/folders\/f1\/memory\/m1$/);
      expect(JSON.parse(String(patch?.[1]?.body))).toEqual({ pinned: true });
    });
  });
});
