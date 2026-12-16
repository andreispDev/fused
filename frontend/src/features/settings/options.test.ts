import { describe, expect, it } from "vitest";
import { parseWords } from "./options";

describe("parseWords", () => {
  it("splits on commas, trims, and drops empty and repeated words", () => {
    expect(parseWords(" MLBB, Andrei,, MLBB , sana all ")).toEqual(["MLBB", "Andrei", "sana all"]);
    expect(parseWords("")).toEqual([]);
  });
});
