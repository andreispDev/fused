import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../../../shared/types/api";
import { RolesTab } from "./RolesTab";

const writer: Role = {
  id: "writer",
  name: "Writer",
  base: "writer",
  instructions: "",
  answer_format: "plain",
  built_in: true,
};
const mine: Role = { ...writer, id: "r1", name: "Formal writer", built_in: false };

function renderTab(roles: Role[]) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(
      init?.method === "POST"
        ? Response.json({ ...mine, id: "r2", name: "Writer (copy)" }, { status: 201 })
        : Response.json(roles),
    ),
  );
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RolesTab />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("RolesTab", () => {
  it("lets built-in roles be copied but not edited or deleted", async () => {
    renderTab([writer, mine]);

    expect(await screen.findByRole("button", { name: "Copy Writer" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Writer" })).toBeNull();
    expect(screen.getByRole("button", { name: "Delete Formal writer" })).toBeInTheDocument();
  });

  it("copies a role with the same kind, and a copy of its name", async () => {
    const fetchMock = renderTab([writer]);

    fireEvent.click(await screen.findByRole("button", { name: "Copy Writer" }));

    await vi.waitFor(() => {
      const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
      expect(JSON.parse(String(post?.[1]?.body))).toEqual({
        name: "Writer (copy)",
        base: "writer",
        instructions: "",
        answer_format: null,
      });
    });
  });
});
