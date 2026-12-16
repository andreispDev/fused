import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

describe("Markdown", () => {
  it("renders the teaching-outline headers without colorful emojis", () => {
    render(<Markdown text={"## 🧭 Quick Answer\nAn API lets programs talk 😊."} />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/^Quick Answer$/);
    expect(screen.getByText("An API lets programs talk.")).toBeInTheDocument();
  });

  it("turns the quiz answer into a click-to-reveal <details>", () => {
    const { container } = render(
      <Markdown text={"<details><summary>Show answer</summary>42</details>"} />,
    );

    expect(container.querySelector("details summary")).toHaveTextContent("Show answer");
  });

  it("removes scripts and event handlers from model output", () => {
    const { container } = render(
      <Markdown text={'<script>alert(1)</script><img src="x" onerror="alert(1)">'} />,
    );

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("onerror")).toBeNull();
  });

  it("renders GitHub tables", () => {
    render(<Markdown text={"| A | B |\n|---|---|\n| 1 | 2 |"} />);

    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
