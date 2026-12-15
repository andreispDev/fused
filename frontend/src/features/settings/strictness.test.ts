import { describe, expect, it } from "vitest";
import { presetFor, roundThreshold } from "./strictness";

describe("strictness", () => {
  it("names the matching preset", () => {
    expect(presetFor(0.35)).toBe("relaxed");
    expect(presetFor(0.45000000000000007)).toBe("normal");
    expect(presetFor(0.6)).toBe("strict");
  });

  it("calls other values custom", () => {
    expect(presetFor(0.5)).toBe("custom");
    expect(presetFor(0.2)).toBe("custom");
  });

  it("rounds slider floats to two decimals", () => {
    expect(roundThreshold(0.45000000000000007)).toBe(0.45);
  });
});
