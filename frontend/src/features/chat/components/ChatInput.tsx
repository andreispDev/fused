import { ArrowUp, Square } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Button } from "../../../shared/components/Button";
import { useChatInput } from "../hooks/useChatInput";

type Props = {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  /** Buttons at the bottom-left of the box (e.g. Attach). */
  tools?: ReactNode;
  /** Shown above the box (e.g. the attached file). */
  above?: ReactNode;
  /** Lets the parent put the cursor in the box. */
  inputRef?: Ref<HTMLTextAreaElement>;
};

/** Message box with a round Send / Stop button. */
export function ChatInput({ isStreaming, onSend, onStop, tools, above, inputRef }: Props) {
  const { draft, setDraft, submit, onKeyDown, awaitsSecondEnter } = useChatInput({
    isStreaming,
    onSend,
    onStop,
  });

  return (
    <form onSubmit={submit} className="px-5 pt-2 pb-4 lg:px-8">
      {above && (
        <div className="mx-auto mb-2 flex max-w-3xl flex-col gap-2 empty:hidden">{above}</div>
      )}
      {awaitsSecondEnter && (
        <p role="status" className="mx-auto mb-2 max-w-3xl animate-fade text-xs text-fg-muted">
          Grammar checked — fix anything you like, then press Enter again to send.
        </p>
      )}
      <div className="composer mx-auto max-w-3xl rounded-2xl border border-border bg-elevated shadow-mac transition-[border-color,box-shadow,translate] duration-(--duration-slow) focus-within:-translate-y-px focus-within:border-primary/50">
        <textarea
          ref={inputRef}
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Ask anything…"
          className="block max-h-60 min-h-13 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[0.9375rem] leading-relaxed [field-sizing:content] placeholder:text-fg-subtle focus:outline-none"
        />
        <div className="flex items-center justify-between gap-3 px-3 pb-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {tools}
            <p className="hidden text-xs whitespace-nowrap text-fg-subtle 2xl:block">
              <kbd className="font-sans">Enter</kbd> to send ·{" "}
              <kbd className="font-sans">Shift + Enter</kbd> for a new line
            </p>
          </div>
          {isStreaming ? (
            <Button
              size="icon"
              className="explain-pop size-8 justify-center rounded-full"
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
              className="explain-pop size-8 justify-center rounded-full transition-[scale,opacity,filter] enabled:hover:scale-105"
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
