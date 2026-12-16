import { describe, expect, it } from "vitest";
import { formatBytes, loadOf, percentOf } from "./format";

describe("dashboard formatting", () => {
  it("formats sizes in binary units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(3 * 1024 ** 3)).toBe("3.0 GB");
  });

  it("works out percent and load level", () => {
    expect(percentOf(1, 4)).toBe(25);
    expect(percentOf(1, 0)).toBe(0);
    expect([loadOf(50), loadOf(85), loadOf(97)]).toEqual(["normal", "high", "critical"]);
  });
});
