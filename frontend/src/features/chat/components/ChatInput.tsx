import { Button } from "../../../shared/components/Button";
import { useChatInput } from "../hooks/useChatInput";

type Props = {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
};

/** Message box with Send / Stop. */
export function ChatInput({ isStreaming, onSend, onStop }: Props) {
  const { draft, setDraft, submit, onKeyDown } = useChatInput({ isStreaming, onSend, onStop });

  return (
    <form onSubmit={submit} className="border-t border-slate-200 bg-white p-3">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <textarea
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder="Ask anything… (Enter to send, Shift+Enter for a new line)"
          className="max-h-48 min-h-11 flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-[15px] [field-sizing:content] focus:border-indigo-500 focus:outline-none"
        />
        {isStreaming ? (
          <Button variant="danger" onClick={onStop} title="Stop (Esc)">
            Stop
          </Button>
        ) : (
          <Button type="submit" disabled={!draft.trim()}>
            Send
          </Button>
        )}
      </div>
    </form>
  );
}
