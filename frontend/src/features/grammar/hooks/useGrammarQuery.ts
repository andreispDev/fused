import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { GrammarCheck } from "../../../shared/types/api";
import { checkGrammar } from "../api";

export type GrammarStatus =
  | "idle" // nothing (or too little) typed yet
  | "manual" // "Check" mode: waiting for the user to ask
  | "checking" // first check of this text is running
  | "ok" // English, no issues
  | "issues"
  | "not-english"
  | "off" // turned off in Settings
  | "error";

const grammarKeys = { check: (text: string) => ["grammar", text] as const };

export function statusOf(result: GrammarCheck | undefined, isError: boolean): GrammarStatus {
  if (isError) return "error";
  if (!result) return "checking";
  if (!result.enabled) return result.language ? "not-english" : "off";
  if (result.corrected === null) return "idle";
  return result.issues.length > 0 ? "issues" : "ok";
}

/** One grammar check per text: old requests are cancelled, the same text is never re-sent. */
export function useGrammarQuery(text: string, enabled: boolean) {
  return useQuery({
    queryKey: grammarKeys.check(text),
    queryFn: ({ signal }) => checkGrammar(text, signal), // aborted when the key changes
    enabled: enabled && text.trim() !== "",
    staleTime: Infinity, // the same text always gets the same answer
    placeholderData: keepPreviousData, // keep the last result on screen: no flicker while typing
    retry: false,
  });
}
