import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Task } from "../../../shared/types/api";
import { TasksPanel } from "./TasksPanel";

const task: Task = {
  id: "t1",
  project_id: "p1",
  title: "Review chapter 3",
  done: false,
  due_date: null,
  remind_at: null,
  repeat: "none",
  reminded: false,
  reminder_missed: false,
  created_at: "2026-12-01T00:00:00Z",
};

function renderPanel(tasks: Task[]) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method === "POST") return Promise.resolve(Response.json(task, { status: 201 }));
    if (init?.method === "PATCH") return Promise.resolve(Response.json({ ...task, done: true }));
    return Promise.resolve(Response.json(tasks));
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TasksPanel projectId="p1" />
    </QueryClientProvider>,
  );
  return fetchMock;
}

const body = (fetchMock: ReturnType<typeof renderPanel>, method: string): unknown => {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === method);
  return JSON.parse(String(call?.[1]?.body));
};

afterEach(() => vi.unstubAllGlobals());

describe("TasksPanel", () => {
  it("adds a task with no reminder", async () => {
    const fetchMock = renderPanel([]);
    fireEvent.change(screen.getByPlaceholderText(/Add a task/), {
      target: { value: "  Review chapter 3 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(() =>
      expect(body(fetchMock, "POST")).toEqual({
        title: "Review chapter 3",
        due_date: null,
        remind_at: null,
        repeat: "none",
      }),
    );
  });

  it("ticks a task done", async () => {
    const fetchMock = renderPanel([task]);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Done: Review chapter 3" }));

    await waitFor(() => expect(body(fetchMock, "PATCH")).toEqual({ done: true }));
  });
});
