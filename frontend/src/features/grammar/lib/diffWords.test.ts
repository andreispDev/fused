import { describe, expect, it } from "vitest";
import { diffWords } from "./diffWords";

describe("diffWords", () => {
  it("marks removed and added words and keeps the shared ones", () => {
    expect(diffWords("she go", "She went")).toEqual([
      { kind: "removed", text: "she go" },
      { kind: "added", text: "She went" },
    ]);
    expect(diffWords("I has a apple", "I have an apple")).toEqual([
      { kind: "same", text: "I" },
      { kind: "removed", text: "has a" },
      { kind: "added", text: "have an" },
      { kind: "same", text: "apple" },
    ]);
  });

  it("handles pure additions and identical text", () => {
    expect(diffWords("went", "went to the")).toEqual([
      { kind: "same", text: "went" },
      { kind: "added", text: "to the" },
    ]);
    expect(diffWords("ok", "ok")).toEqual([{ kind: "same", text: "ok" }]);
  });
});
