import { describe, expect, it } from "vitest";
import { htmlToBlocks, tablesOf } from "./htmlToBlocks";

describe("htmlToBlocks", () => {
  it("keeps headings, styles and lists", () => {
    const html =
      "<h2>Leave</h2><p>I ask for <strong>three</strong> days.</p><ul><li><p>Mon</p></li><li><p>Tue</p></li></ul>";

    expect(htmlToBlocks(html)).toEqual([
      { kind: "heading", level: 2, runs: [{ text: "Leave" }] },
      {
        kind: "paragraph",
        runs: [{ text: "I ask for " }, { text: "three", bold: true }, { text: " days." }],
      },
      { kind: "bullet", runs: [{ text: "Mon" }] },
      { kind: "bullet", runs: [{ text: "Tue" }] },
    ]);
  });

  it("reads an answer's tables for Excel", () => {
    const html =
      '<div class="markdown"><p>Costs:</p><table><thead><tr><th>Item</th><th>Cost</th></tr></thead><tbody><tr><td>Rice</td><td>50</td></tr></tbody></table></div>';

    expect(tablesOf(html)).toEqual([
      [
        ["Item", "Cost"],
        ["Rice", "50"],
      ],
    ]);
  });
});
