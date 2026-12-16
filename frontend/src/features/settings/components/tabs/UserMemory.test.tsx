import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserMemory } from "./UserMemory";

function renderPanel(facts: string[]) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(
      init?.method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({ facts }),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <UserMemory enabled onToggle={() => undefined} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("UserMemory", () => {
  it("lists what is remembered", async () => {
    renderPanel(["The user's name is Andrei.", "The user studies nursing."]);

    expect(await screen.findByText("The user's name is Andrei.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Forget everything" })).toBeInTheDocument();
  });

  it("forgets one fact by its place in the list", async () => {
    const fetchMock = renderPanel(["The user's name is Andrei.", "The user studies nursing."]);

    fireEvent.click(
      await screen.findByRole("button", { name: "Forget: The user studies nursing." }),
    );

    await vi.waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) => init?.method === "DELETE" && url.endsWith("/memory/1"),
        ),
      ).toBe(true),
    );
  });

  it("says when nothing is remembered", async () => {
    renderPanel([]);

    expect(await screen.findByText("Nothing remembered yet.")).toBeInTheDocument();
  });
});
