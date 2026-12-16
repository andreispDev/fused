import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toggle } from "./Toggle";

describe("Toggle", () => {
  it("is a labelled switch that reports the new state", async () => {
    const onChange = vi.fn();
    render(<Toggle label="Quiz" checked={false} onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Quiz" });
    expect(toggle).not.toBeChecked();

    // The switch starts listening right after it mounts.
    await waitFor(() => {
      fireEvent.click(toggle);
      expect(onChange).toHaveBeenCalledWith(true);
    });
  });
});
