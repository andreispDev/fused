import { describe, expect, it } from "vitest";
import type { Message } from "../../shared/types/api";
import { notYetSaved } from "./pendingQuestion";

const saved = (role: Message["role"], content: string) => ({ role, content }) as Message;

describe("notYetSaved", () => {
  it("hides the waiting question once the history shows it (no double bubble)", () => {
    expect(notYetSaved([saved("user", "Hi there")], "Hi there")).toBeNull();
  });

  it("shows it while the history doesn't have it yet", () => {
    expect(notYetSaved([], "Hi there")).toBe("Hi there");
    expect(notYetSaved([saved("user", "Hi"), saved("assistant", "Hello")], "Hi")).toBe("Hi");
  });
});
