import { describe, expect, it } from "vitest";
import type { Message } from "../../shared/types/api";
import { findRepeats } from "./explainedAgain";

const message = (role: Message["role"], content: string, id: string) =>
  ({ id, role, content, mode: "general", created_at: "", sources: [] }) as unknown as Message;

describe("findRepeats", () => {
  it("folds an answer when the same question is asked right after it", () => {
    const messages = [
      message("user", "What is DNS?", "q1"),
      message("assistant", "First try", "a1"),
      message("user", "What is DNS?", "q2"),
      message("assistant", "Clearer try", "a2"),
    ];

    const repeats = findRepeats(messages);

    expect([...repeats.replacedAnswers]).toEqual([1]);
    expect([...repeats.repeatedQuestions]).toEqual([2]);
  });

  it("leaves different questions alone", () => {
    const messages = [
      message("user", "What is DNS?", "q1"),
      message("assistant", "DNS is…", "a1"),
      message("user", "What is HTTP?", "q2"),
    ];

    expect(findRepeats(messages).replacedAnswers.size).toBe(0);
  });
});
