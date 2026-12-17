import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChangeSet, FolderFile, LinkedFolder } from "../../../shared/types/api";
import { WorkspacePanel } from "./WorkspacePanel";

const folder: LinkedFolder = {
  path: "C:\\Projects\\shop",
  linked_at: "2026-12-18T00:00:00Z",
  indexed_at: "2026-12-18T00:00:01Z",
  skipped: 1,
  total: 2,
  ready: 2,
  failed: 0,
};
const file = (path: string, editable = true): FolderFile => ({
  id: path,
  path,
  size_bytes: 10,
  status: "ready",
  editable,
  error_msg: null,
});
const proposed: ChangeSet = {
  id: "s1",
  request: "It should add",
  summary: "Adds instead of subtracting.",
  created_at: "2026-12-18T00:00:02Z",
  changes: [
    {
      id: "c1",
      path: "src/math.py",
      status: "proposed",
      diff: ["@@ -1,2 +1,2 @@", "-    return a - b", "+    return a + b"],
      added: 1,
      removed: 1,
    },
  ],
};

function renderPanel(linked: LinkedFolder | null, sets: ChangeSet[] = []) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith("/workspace")) return Promise.resolve(Response.json(linked));
    if (url.endsWith("/workspace/files"))
      return Promise.resolve(Response.json([file("guide.pdf", false), file("src/math.py")]));
    if (url.endsWith("/changes") && init?.method === "POST")
      return Promise.resolve(Response.json(proposed, { status: 201 }));
    if (url.endsWith("/changes")) return Promise.resolve(Response.json(sets));
    if (url.endsWith("/apply")) return Promise.resolve(Response.json(proposed.changes[0]));
    return Promise.resolve(Response.json({ desktop: false }));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <WorkspacePanel projectId="p1" />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("WorkspacePanel", () => {
  it("asks for a folder path when none is linked", async () => {
    renderPanel(null);

    expect(await screen.findByText("Link a folder on this computer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Link folder" })).toBeDisabled();
  });

  it("proposes a change in the chosen file; documents can't be chosen", async () => {
    const fetchMock = renderPanel(folder);
    await screen.findByText("2 files read · 1 skipped");
    expect(screen.queryByRole("checkbox", { name: "Choose guide.pdf" })).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole("checkbox", { name: "Choose src/math.py" }));
    fireEvent.change(screen.getByLabelText("Ask for a change"), {
      target: { value: "It should add" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Propose a change/ }));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        ([url, init]) => url.endsWith("/changes") && init?.method === "POST",
      );
      expect(JSON.parse(String(post?.[1]?.body))).toEqual({
        request: "It should add",
        files: ["src/math.py"],
      });
    });
  });

  it("writes a file only when its change is approved", async () => {
    const fetchMock = renderPanel(folder, [proposed]);

    fireEvent.click(await screen.findByRole("button", { name: "Approve and write" }));

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => url.endsWith("/changes/c1/apply"))).toBe(true),
    );
    expect(screen.getByLabelText("Diff of src/math.py")).toHaveTextContent(/\+\s+return a \+ b/);
  });
});
