import { describe, expect, it } from "vitest";
import { fromLocalInput, localDate, toLocalInput } from "./dates";

describe("planner dates", () => {
  it("gives the user's own day", () => {
    expect(localDate(new Date(2026, 11, 8, 23, 30))).toBe("2026-12-08");
  });

  it("round-trips a reminder time through the datetime-local field", () => {
    const iso = fromLocalInput("2026-12-18T09:05");
    expect(iso).not.toBeNull();
    expect(toLocalInput(iso)).toBe("2026-12-18T09:05");
  });

  it("treats an empty field as no reminder", () => {
    expect(fromLocalInput("")).toBeNull();
    expect(toLocalInput(null)).toBe("");
  });
});
