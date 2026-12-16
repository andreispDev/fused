import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiffText } from "./DiffText";

describe("DiffText", () => {
  it("strikes removed words and highlights added ones, keeping the rest", () => {
    const { container } = render(<DiffText before="she go to school" after="She went to school" />);

    const removed = screen.getByText("she go");
    const added = screen.getByText("She went");
    expect(removed).toHaveClass("line-through");
    expect(added).toHaveClass("text-success");
    expect(container).toHaveTextContent("to school");
  });

  it("tells screen readers what was removed and added", () => {
    render(<DiffText before="dont" after="don't" />);

    expect(screen.getByText("removed:")).toHaveClass("sr-only");
    expect(screen.getByText("added:")).toHaveClass("sr-only");
  });

  it("shows unchanged text without any marks", () => {
    const { container } = render(<DiffText before="All good." after="All good." />);

    expect(container.querySelector(".line-through")).toBeNull();
    expect(container).toHaveTextContent("All good.");
  });
});
