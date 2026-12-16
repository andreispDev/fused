import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LockScreen } from "./LockScreen";

function renderLockScreen(response: Response) {
  const fetchMock = vi.fn(() => Promise.resolve(response));
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LockScreen />
    </QueryClientProvider>,
  );
  return fetchMock;
}

describe("LockScreen", () => {
  it("keeps Unlock off until the PIN is long enough, and keeps only digits", () => {
    renderLockScreen(new Response(null, { status: 204 }));
    const field = screen.getByLabelText("PIN");

    fireEvent.change(field, { target: { value: "12a" } });

    expect(field).toHaveValue("12");
    expect(screen.getByRole("button", { name: "Unlock" })).toBeDisabled();
  });

  it("shows the backend's message for a wrong PIN", async () => {
    const fetchMock = renderLockScreen(
      Response.json({ error: "wrong_pin", message: "That PIN is not right." }, { status: 401 }),
    );

    fireEvent.change(screen.getByLabelText("PIN"), { target: { value: "0000" } });
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That PIN is not right.");
    expect(fetchMock).toHaveBeenCalledWith("/api/lock/unlock", expect.anything());
  });
});
