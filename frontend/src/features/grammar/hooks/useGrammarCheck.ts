import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import type { GrammarCheck } from "../../../shared/types/api";
import { useGrammarSettings } from "../../settings";
import { checkGrammar } from "../api";

export type GrammarStatus =
  | "idle" // nothing (or too little) typed yet
  | "checking" // first check of this text is running
  | "ok" // English, no issues
  | "issues"
  | "not-english"
  | "off" // turned off in Settings
  | "error";

const grammarKeys = { check: (text: string) => ["grammar", text] as const };

function statusOf(result: GrammarCheck | undefined, isError: boolean): GrammarStatus {
  if (isError) return "error";
  if (!result) return "checking";
  if (!result.enabled) return result.language ? "not-english" : "off";
  if (result.corrected === null) return "idle";
  return result.issues.length > 0 ? "issues" : "ok";
}

/** Checks `text` after typing pauses. Old requests are cancelled; unchanged text isn't re-sent. */
export function useGrammarCheck(text: string) {
  const settings = useGrammarSettings();
  const checkedText = useDebounce(text, settings?.delay_ms ?? 0);
  const isOn = settings?.enabled === true;
  const hasText = checkedText.trim() !== "";
  const query = useQuery({
    queryKey: grammarKeys.check(checkedText),
    queryFn: ({ signal }) => checkGrammar(checkedText, signal), // aborted when the key changes
    enabled: isOn && hasText,
    staleTime: Infinity, // the same text always gets the same answer
    placeholderData: keepPreviousData, // keep the last result on screen: no flicker while typing
    retry: false,
  });

  if (settings === null || (isOn && text.trim() === "")) return { status: "idle" as const };
  if (!isOn) return { status: "off" as const };
  const isFresh = !query.isPlaceholderData && checkedText === text;
  return {
    status: statusOf(query.data, query.isError),
    result: query.data,
    /** A newer check is waiting or running; the result shown is for older text. */
    isUpdating: !isFresh || query.isFetching,
    /** Fixes can be applied only while their offsets match the text in the box. */
    canApply: isFresh && !query.isFetching,
    error: query.error?.message ?? null,
  };
}
