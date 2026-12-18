import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GrammarCheck } from "../../../shared/types/api";
import { useChatDraft } from "../../chat";
import { GrammarPane } from "./GrammarPane";

const check = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("../hooks/useGrammarCheck", () => ({ useGrammarCheck: () => check.current }));
const rewrites = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("../hooks/useRewrites", () => ({ useRewrites: () => rewrites.current }));
const explaining = vi.hoisted(() => ({ current: false }));
vi.mock("../hooks/useGrammarReasons", () => ({
  useGrammarReasons: (result: GrammarCheck) => ({
    issues: explaining.current
      ? result.issues.map((issue) => ({ ...issue, reason: "" }))
      : result.issues,
    isExplaining: explaining.current,
  }),
}));
const NOT_ASKED = { ask: () => undefined, isAsked: false, isOutdated: false, rewrites: [] };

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
  beforeEach(() => {
    useChatDraft.setState({ draft: TEXT });
    rewrites.current = NOT_ASKED;
    explaining.current = false;
  });

  it("shows the fixes before their reasons arrive", () => {
    explaining.current = true;
    showIssues();

    expect(screen.getAllByText("Explaining why…")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Apply" })[0]).toBeEnabled();
  });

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

  it("offers better ways to say it; Use this puts one in the message box", () => {
    const professional = "She attended school yesterday.";
    rewrites.current = {
      ...NOT_ASKED,
      isAsked: true,
      rewrites: [{ style: "professional", text: professional }],
    };
    showIssues();

    const list = screen.getByRole("list", { name: "Better ways to say it" });
    expect(within(list).getByText(/Polished/)).toBeInTheDocument();
    fireEvent.click(within(list).getByRole("button", { name: "Use this" }));

    expect(useChatDraft.getState().draft).toBe(professional);
  });
});
