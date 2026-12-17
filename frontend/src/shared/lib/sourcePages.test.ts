import { describe, expect, it } from "vitest";
import type { Source } from "../types/api";
import { sourcePages } from "./sourcePages";

function source(page: number, file?: string): Source {
  return { page, chunk_index: page, score: 0.8, snippet: "", file_id: file, file_name: file };
}

describe("sourcePages", () => {
  it("lists one file's pages once each, in order", () => {
    expect(sourcePages([source(4, "a.pdf"), source(2, "a.pdf"), source(4, "a.pdf")])).toBe(
      "p. 2, 4",
    );
  });

  it("names each file when the answer used several", () => {
    expect(sourcePages([source(3, "a.pdf"), source(1, "b.pdf"), source(1, "a.pdf")])).toBe(
      "a.pdf p. 1, 3 · b.pdf p. 1",
    );
  });

  it("gives a linked folder's code files by line, with the file's path", () => {
    const lines = [
      { ...source(41, "src/app.py"), line: 41 },
      { ...source(1, "src/app.py"), line: 1 },
    ];
    expect(sourcePages(lines)).toBe("src/app.py line 1, 41");
  });

  it("reads answers saved before sources named their file", () => {
    expect(sourcePages([source(2), source(1)])).toBe("p. 1, 2");
  });
});
