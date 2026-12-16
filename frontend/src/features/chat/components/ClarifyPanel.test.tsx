import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ClarifyPanel } from "./ClarifyPanel";

describe("ClarifyPanel", () => {
  it("explains again only after something is ticked", () => {
    render(<ClarifyPanel onExplainAgain={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Explain again" })).toBeDisabled();
  });

  it("sends the ticked extras, with Simpler words as the simpler switch", () => {
    const onExplainAgain = vi.fn();
    render(<ClarifyPanel onExplainAgain={onExplainAgain} />);

    fireEvent.click(screen.getByLabelText("Table"));
    fireEvent.click(screen.getByLabelText("Real-life scenario"));
    fireEvent.click(screen.getByLabelText("Simpler words"));
    fireEvent.click(screen.getByRole("button", { name: "Explain again" }));

    expect(onExplainAgain).toHaveBeenCalledWith({ simpler: true, extras: ["table", "scenario"] });
  });
});
