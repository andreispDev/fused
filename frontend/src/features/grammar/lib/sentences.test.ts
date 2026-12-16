import { describe, expect, it } from "vitest";
import { sentenceWithFix } from "./sentences";

describe("sentenceWithFix", () => {
  const text = "I like tea. she go to school yesterday. It was fun!";

  it("shows the whole sentence that holds the fix", () => {
    const start = text.indexOf("she go");
    const fix = { start, end: start + "she go".length, suggestion: "She went" };
    expect(sentenceWithFix(text, fix)).toEqual({
      before: "she go to school yesterday.",
      after: "She went to school yesterday.",
    });
  });

  it("works for a fix at the very end (adding the full stop)", () => {
    const short = "she went home";
    const fix = { start: 9, end: 13, suggestion: "home." };
    expect(sentenceWithFix(short, fix)).toEqual({
      before: "she went home",
      after: "she went home.",
    });
  });

  it("works for the first sentence", () => {
    const fix = { start: 2, end: 6, suggestion: "love" };
    expect(sentenceWithFix(text, fix).after).toBe("I love tea.");
  });
});
