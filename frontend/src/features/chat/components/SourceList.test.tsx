import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Source } from "../../../shared/types/api";
import { SourceList } from "./SourceList";

const SOURCES: Source[] = [
  { page: 7, chunk_index: 12, score: 0.812, snippet: "Plants release oxygen." },
  { page: 3, chunk_index: 4, score: 0.64, snippet: "Chlorophyll absorbs light." },
  { page: 7, chunk_index: 13, score: 0.5, snippet: "Oxygen leaves through stomata." },
];

describe("SourceList", () => {
  it("lists each cited page once, in order", () => {
    render(<SourceList sources={SOURCES} />);
    expect(screen.getByText("p. 3, 7")).toBeInTheDocument();
  });

  it("shows every passage with its page, match and text", () => {
    render(<SourceList sources={SOURCES} />);
    expect(screen.getAllByText(/^Page \d+$/).map((el) => el.textContent)).toEqual([
      "Page 7",
      "Page 3",
      "Page 7",
    ]);
    expect(screen.getByText("81% match")).toBeInTheDocument();
    expect(screen.getByText("Chlorophyll absorbs light.")).toBeInTheDocument();
  });
});
