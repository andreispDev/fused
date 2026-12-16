import { describe, expect, it } from "vitest";
import { splitMatches } from "./highlight";

describe("splitMatches", () => {
  it("marks every searched word, in any case", () => {
    expect(splitMatches("Plants need light. PLANTS grow.", ["plants"])).toEqual([
      { text: "Plants", isMatch: true },
      { text: " need light. ", isMatch: false },
      { text: "PLANTS", isMatch: true },
      { text: " grow.", isMatch: false },
    ]);
  });

  it("treats symbols in the search as plain text", () => {
    expect(splitMatches("costs $5 (today)", ["(today)"])).toEqual([
      { text: "costs $5 ", isMatch: false },
      { text: "(today)", isMatch: true },
    ]);
  });

  it("returns the whole text when nothing is searched", () => {
    expect(splitMatches("hello", [])).toEqual([{ text: "hello", isMatch: false }]);
  });
});
