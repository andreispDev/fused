import type { Message } from "../../shared/types/api";

/** Where the same question was asked again right after its answer ("Explain again"). */
export type Repeats = {
  /** Answers that a newer answer to the same question replaced (shown folded). */
  replacedAnswers: Set<number>;
  /** The repeated questions (shown as a small "Explained again" line, not a second bubble). */
  repeatedQuestions: Set<number>;
};

/** Finds question → answer → same question again, by position in the list. */
export function findRepeats(messages: Message[]): Repeats {
  const replacedAnswers = new Set<number>();
  const repeatedQuestions = new Set<number>();
  messages.forEach((message, index) => {
    const answer = messages[index - 1];
    const question = messages[index - 2];
    const isRepeat =
      message.role === "user" &&
      answer?.role === "assistant" &&
      question?.role === "user" &&
      question.content.trim() === message.content.trim();
    if (!isRepeat) return;
    replacedAnswers.add(index - 1);
    repeatedQuestions.add(index);
  });
  return { replacedAnswers, repeatedQuestions };
}
