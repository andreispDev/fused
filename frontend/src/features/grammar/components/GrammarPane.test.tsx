import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GrammarCheck } from "../../../shared/types/api";
import { useChatDraft } from "../../chat";
import { GrammarPane } from "./GrammarPane";

const check = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("../hooks/useGrammarCheck", () => ({ useGrammarCheck: () => check.current }));

const TEXT = "she go to school yesterday";
const RESULT: GrammarCheck = {
  enabled: true,
  language: "en",
  corrected: "She went to school yesterday.",
  issues: [
    {
      original: "she go",
      suggestion: "She went",
      reason: "Use went for the past.",
      start: 0,
      end: 6,
    },
    {
      original: "yesterday",
      suggestion: "yesterday.",
      reason: "End with a period.",
      start: 17,
      end: 26,
    },
  ],
};

function showIssues(canApply = true) {
  check.current = { status: "issues", result: RESULT, canApply, isUpdating: !canApply };
  render(<GrammarPane />);
}

describe("GrammarPane", () => {
  beforeEach(() => useChatDraft.setState({ draft: TEXT }));

  it("lists each fix with its reason; Apply changes the message box", () => {
    showIssues();

    expect(screen.getByText("Use went for the past.")).toBeInTheDocument();
    const [tenseCard] = screen.getAllByRole("listitem");
    if (!tenseCard) throw new Error("no suggestion card");
    fireEvent.click(within(tenseCard).getByRole("button", { name: "Apply" }));

    expect(useChatDraft.getState().draft).toBe("She went to school yesterday");
  });

  it("applies all fixes at once", () => {
    showIssues();
    fireEvent.click(screen.getByRole("button", { name: "Apply all" }));
    expect(useChatDraft.getState().draft).toBe("She went to school yesterday.");
  });

  it("can't apply fixes for older text while a new check runs", () => {
    showIssues(false);
    expect(screen.getByRole("button", { name: "Apply all" })).toBeDisabled();
  });

  it("says when the text is not English", () => {
    check.current = {
      status: "not-english",
      result: { ...RESULT, enabled: false, language: "tl" },
    };
    render(<GrammarPane />);
    expect(screen.getByRole("status")).toHaveTextContent("works for English only");
    expect(screen.getByRole("status")).toHaveTextContent("Filipino"); // how browsers name "tl";
  });

  it("Check mode: the Check button asks for a check of the message box", () => {
    check.current = { status: "manual", mode: "button" };
    render(<GrammarPane />);

    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(useChatDraft.getState().checkRequest).toBe(TEXT);
  });
});
