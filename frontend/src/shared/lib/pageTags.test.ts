import { describe, expect, it } from "vitest";
import { withoutPageTags } from "./pageTags";

describe("withoutPageTags", () => {
  it("drops page tags and the space before them, keeping punctuation", () => {
    expect(withoutPageTags("Plants use light [p. 1]. Water too [p. 2-3], and air [p.4].")).toBe(
      "Plants use light. Water too, and air.",
    );
  });

  it("leaves other brackets alone", () => {
    expect(withoutPageTags("See [the guide](x) and [1].")).toBe("See [the guide](x) and [1].");
  });
});
