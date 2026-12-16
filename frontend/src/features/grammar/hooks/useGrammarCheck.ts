import { useDebounce } from "../../../shared/hooks/useDebounce";
import type { GrammarSettings } from "../../../shared/types/api";
import { useChatDraft } from "../../chat";
import { useGrammarSettings } from "../../settings";
import { statusOf, useGrammarQuery, type GrammarStatus } from "./useGrammarQuery";

/** While typing: the draft after a pause. Otherwise: the text the user last asked to check. */
function useCheckedText(text: string, settings: GrammarSettings | null): string {
  const debounced = useDebounce(text, settings?.delay_ms ?? 0);
  const checkRequest = useChatDraft((state) => state.checkRequest);
  return settings?.check_mode === "typing" ? debounced : (checkRequest ?? "");
}

/** Checks the message box text, when Settings → Grammar → Check says to. */
export function useGrammarCheck(text: string) {
  const settings = useGrammarSettings();
  const checkedText = useCheckedText(text, settings);
  const isOn = settings?.enabled === true;
  const query = useGrammarQuery(checkedText, isOn);
  const mode = settings?.check_mode ?? "typing";
  const hasText = text.trim() !== "";

  let status: GrammarStatus = statusOf(query.data, query.isError);
  if (settings === null || (isOn && !hasText)) status = "idle";
  else if (!isOn) status = "off";
  else if (checkedText.trim() === "") status = mode === "typing" ? "checking" : "manual";

  const isFresh = !query.isPlaceholderData && checkedText === text;
  return {
    status,
    mode,
    result: query.data,
    /** The result shown is for older text (a newer check is waiting, or the text changed). */
    isUpdating: !isFresh || query.isFetching,
    /** Fixes can be applied only while their offsets match the text in the box. */
    canApply: isFresh && !query.isFetching,
    error: query.error?.message ?? null,
  };
}
