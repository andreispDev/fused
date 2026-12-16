import { describe, expect, it } from "vitest";
import { toPlainText } from "./plainText";

describe("toPlainText", () => {
  it("drops Markdown marks, emoji, page tags and hidden quiz answers", () => {
    const answer = [
      "## 🧭 Quick Answer",
      "Plants make **food** from light [p. 2].",
      "<details><summary>Show answer</summary>Sunlight</details>",
    ].join("\n\n");

    expect(toPlainText(answer)).toBe("Quick Answer\nPlants make food from light .");
  });
});
