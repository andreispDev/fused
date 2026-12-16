import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressLine } from "./ProgressLine";

describe("ProgressLine", () => {
  it("shows the step and how far the summary got", () => {
    render(<ProgressLine progress={{ message: "Summarizing section 3/8…", done: 3, total: 8 }} />);

    expect(screen.getByRole("status")).toHaveTextContent("Summarizing section 3/8…");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "38");
  });
});
