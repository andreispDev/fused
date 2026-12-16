import { describe, expect, it } from "vitest";
import type { GrammarIssue } from "../../../shared/types/api";
import { applyAll, applyIssue } from "./fixes";

const TEXT = "she go to school yesterday";
const TENSE: GrammarIssue = {
  original: "she go",
  suggestion: "She went",
  reason: "",
  start: 0,
  end: 6,
};
const PERIOD: GrammarIssue = {
  original: "yesterday",
  suggestion: "yesterday.",
  reason: "",
  start: 17,
  end: 26,
};
const ISSUES = [TENSE, PERIOD];

describe("fixes", () => {
  it("applies one fix", () => {
    expect(applyIssue(TEXT, PERIOD)).toBe("she go to school yesterday.");
  });

  it("applies all fixes, in any order", () => {
    expect(applyAll(TEXT, ISSUES)).toBe("She went to school yesterday.");
    expect(applyAll(TEXT, [...ISSUES].reverse())).toBe("She went to school yesterday.");
  });
});
