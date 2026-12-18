import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChangeSet, Scan, Scanners } from "../../../shared/types/api";
import { ScanPanel } from "./ScanPanel";

const scanners: Scanners = {
  can_download: true,
  scanners: [
    { name: "Bandit", purpose: "Risky Python code", ready: true, missing: null },
    { name: "gitleaks", purpose: "Secrets", ready: false, missing: 'Press "Get scanners".' },
  ],
};
const scan: Scan = {
  id: "scan1",
  started_at: "2026-12-18T00:00:00Z",
  status: "done",
  scanners: ["Bandit"],
  notes: ["gitleaks didn't run."],
  counts: { high: 1, medium: 0, low: 0 },
  findings: [
    {
      id: "f1",
      scanner: "Bandit",
      rule: "B602",
      severity: "high",
      path: "tool.py",
      line: 5,
      title: "Subprocess with shell",
      detail: "shell=True",
      fix_hint: "",
      explanation: "What it means: the command runs through a shell.",
      can_fix: true,
    },
  ],
};
const fixSet: ChangeSet = {
  id: "set1",
  request: "Fix this problem",
  summary: "Runs without a shell.",
  created_at: "2026-12-18T00:00:01Z",
  changes: [],
};

function renderPanel() {
  const fetchMock = vi.fn((url: string) => {
    if (url.endsWith("/scanners")) return Promise.resolve(Response.json(scanners));
    if (url.endsWith("/scans/latest")) return Promise.resolve(Response.json(scan));
    if (url.endsWith("/findings/f1/fix"))
      return Promise.resolve(Response.json(fixSet, { status: 201 }));
    return Promise.resolve(Response.json([]));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ScanPanel
        projectId="p1"
        sets={[fixSet]}
        renderChange={(set) => <p key={set.id}>Proposed: {set.summary}</p>}
      />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("ScanPanel", () => {
  it("shows the report by severity, file and line, with the explanation", async () => {
    renderPanel();

    expect(await screen.findByText("1 problem found.")).toBeInTheDocument();
    expect(screen.getByText("High 1 · Medium 0 · Low 0")).toBeInTheDocument();
    expect(screen.getByText(/tool\.py · Line 5/)).toBeInTheDocument();
    expect(screen.getByText(/the command runs through a shell/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get scanners" })).toBeInTheDocument();
  });

  it("Fix this proposes a change and shows it for review, writing nothing", async () => {
    const fetchMock = renderPanel();

    fireEvent.click(await screen.findByRole("button", { name: "Fix this" }));

    expect(await screen.findByText("Proposed: Runs without a shell.")).toBeInTheDocument();
    const urls = fetchMock.mock.calls.map(([url]) => url);
    expect(urls.some((url) => url.endsWith("/findings/f1/fix"))).toBe(true);
    expect(urls.some((url) => url.includes("/apply"))).toBe(false);
  });
});
