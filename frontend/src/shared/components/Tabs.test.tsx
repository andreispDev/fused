import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Tabs } from "./Tabs";

const TABS = [
  { id: "a", label: "Alpha", content: <p>Alpha panel</p> },
  { id: "b", label: "Beta", content: <p>Beta panel</p> },
  { id: "c", label: "Gamma", content: <p>Gamma panel</p> },
];

describe("Tabs", () => {
  it("shows one panel, and arrow keys move the selection (wrapping)", async () => {
    render(<Tabs label="Groups" tabs={TABS} />);
    const alpha = screen.getByRole("tab", { name: "Alpha" });
    const beta = screen.getByRole("tab", { name: "Beta" });
    const gamma = screen.getByRole("tab", { name: "Gamma" });

    expect(alpha).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Alpha panel");
    expect(beta).toHaveAttribute("tabindex", "-1");

    fireEvent.focus(alpha);
    await waitFor(() => {
      fireEvent.keyDown(alpha, { key: "ArrowLeft" });
      expect(gamma).toHaveAttribute("aria-selected", "true");
    });
    expect(screen.getByRole("tabpanel", { name: "Gamma" })).toHaveTextContent("Gamma panel");

    fireEvent.click(beta);
    await waitFor(() => expect(beta).toHaveAttribute("aria-selected", "true"));
    expect(screen.getByRole("tabpanel", { name: "Beta" })).toHaveTextContent("Beta panel");
  });
});
