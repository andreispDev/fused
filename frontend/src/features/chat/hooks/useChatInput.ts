import { useCallback, type FormEvent, type KeyboardEvent } from "react";
import { useChatDraft } from "../draftStore";

type Options = {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
};

/** Draft text + keyboard rules: Enter sends, Shift+Enter adds a line, Esc stops. */
export function useChatInput({ isStreaming, onSend, onStop }: Options) {
  const { draft, setDraft } = useChatDraft();

  const submit = useCallback(
    (event?: FormEvent) => {
      event?.preventDefault();
      const text = draft.trim();
      if (!text || isStreaming) return;
      onSend(text);
      setDraft("");
    },
    [draft, isStreaming, onSend, setDraft],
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

  return { draft, setDraft, submit, onKeyDown };
}
