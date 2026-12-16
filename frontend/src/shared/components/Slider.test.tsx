import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Slider } from "./Slider";

describe("Slider", () => {
  it("shows the value and saves once when the user lets go", async () => {
    const onCommit = vi.fn();
    render(
      <Slider
        label="Creativity"
        value={0.4}
        min={0}
        max={1}
        step={0.1}
        format={String}
        onCommit={onCommit}
      />,
    );
    const thumb = screen.getByRole("slider", { hidden: true }); // hidden until measured, which jsdom never does;
    expect(screen.getByText("0.4")).toBeInTheDocument();

    fireEvent.focus(thumb);
    await new Promise((resolve) => setTimeout(resolve, 50)); // the slider starts listening after mount
    fireEvent.keyDown(thumb, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByText("0.5")).toBeInTheDocument());
    fireEvent.keyUp(thumb, { key: "ArrowRight" });

    await waitFor(() => expect(onCommit).toHaveBeenCalledWith(0.5));
    expect(onCommit.mock.calls).toEqual([[0.5]]);
  });
});
