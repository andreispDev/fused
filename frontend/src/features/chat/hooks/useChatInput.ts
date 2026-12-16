import { useCallback, type FormEvent, type KeyboardEvent } from "react";
import { useGrammarSettings } from "../../settings";
import { useChatDraft } from "../draftStore";

type Options = {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
};

/** Draft text + keyboard rules: Enter sends, Shift+Enter adds a line, Esc stops.
 * Grammar "Before sending": the first Enter checks the text, the second sends it. */
export function useChatInput({ isStreaming, onSend, onStop }: Options) {
  const { draft, setDraft, checkRequest, requestCheck } = useChatDraft();
  const grammar = useGrammarSettings();
  const checksFirst = grammar?.enabled === true && grammar.check_mode === "before_send";
  const isChecked = checkRequest === draft;

  const submit = useCallback(
    (event?: FormEvent) => {
      event?.preventDefault();
      const text = draft.trim();
      if (!text || isStreaming) return;
      if (checksFirst && !isChecked) {
        requestCheck(draft);
        return;
      }
      onSend(text);
      setDraft("");
    },
    [checksFirst, draft, isChecked, isStreaming, onSend, requestCheck, setDraft],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Escape" && isStreaming) {
        onStop();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
        event.preventDefault();
        submit();
      }
    },
    [isStreaming, onStop, submit],
  );

  /** "Before sending" is waiting for the second Enter. */
  const awaitsSecondEnter = checksFirst && isChecked && draft.trim() !== "";
  return { draft, setDraft, submit, onKeyDown, awaitsSecondEnter };
}
