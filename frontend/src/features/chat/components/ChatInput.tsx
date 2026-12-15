import { ArrowUp, Square } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { useChatInput } from "../hooks/useChatInput";

type Props = {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
};

/** Message box with a round Send / Stop button. */
export function ChatInput({ isStreaming, onSend, onStop }: Props) {
  const { draft, setDraft, submit, onKeyDown } = useChatInput({ isStreaming, onSend, onStop });

  return (
    <form onSubmit={submit} className="px-4 pt-2 pb-4">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-elevated shadow-sm transition-colors focus-within:border-border-strong">
        <textarea
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Ask anything…"
          className="block max-h-60 min-h-13 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-relaxed [field-sizing:content] placeholder:text-fg-subtle focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3 px-3 pb-3 pl-4">
          <p className="text-xs text-fg-subtle">
            <kbd className="font-sans">Enter</kbd> to send ·{" "}
            <kbd className="font-sans">Shift + Enter</kbd> for a new line
          </p>
          {isStreaming ? (
            <Button
              size="icon"
              className="size-8 rounded-full"
              onClick={onStop}
              aria-label="Stop"
              title="Stop (Esc)"
            >
              <Square className="size-3 fill-current" aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              className="size-8 rounded-full"
              disabled={!draft.trim()}
              aria-label="Send"
              title="Send (Enter)"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
