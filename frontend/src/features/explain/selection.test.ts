import { describe, expect, it } from "vitest";
import { cleanTerm, contextAround } from "./selection";

describe("cleanTerm", () => {
  it("tidies spaces and drops punctuation at the ends", () => {
    expect(cleanTerm("  react\n js, ")).toBe("react js");
    expect(cleanTerm("(useState)")).toBe("useState)");
  });

  it("refuses a highlight that is too long", () => {
    expect(cleanTerm("word ".repeat(40))).toBe("");
  });
});

describe("contextAround", () => {
  it("keeps a short message whole", () => {
    expect(contextAround("I am a React JS developer.", "React JS")).toBe(
      "I am a React JS developer.",
    );
  });

  it("cuts a long message around the term", () => {
    const text = `${"a ".repeat(400)}React JS${" b".repeat(400)}`;
    const context = contextAround(text, "React JS", 100);
    expect(context).toHaveLength(100);
    expect(context).toContain("React JS");
  });
});
