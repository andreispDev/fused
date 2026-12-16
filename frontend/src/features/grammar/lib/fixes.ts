import type { GrammarIssue } from "../../../shared/types/api";

/** The text with one fix applied. */
export function applyIssue(text: string, issue: GrammarIssue): string {
  return text.slice(0, issue.start) + issue.suggestion + text.slice(issue.end);
}

/** The text with every fix applied; from the end, so earlier offsets stay valid. */
export function applyAll(text: string, issues: GrammarIssue[]): string {
  return [...issues].sort((a, b) => b.start - a.start).reduce(applyIssue, text);
}
