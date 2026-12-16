import {
  ListChecks,
  MessageCircleQuestion,
  ScrollText,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { useActiveFile } from "../hooks/useActiveFile";

// The backend's intent check (services/intent_classifier.py) turns these into whole-file jobs.
const ACTIONS: { label: string; message: string; icon: LucideIcon }[] = [
  { label: "Summarize", message: "Summarize this document", icon: ScrollText },
  { label: "Key points", message: "List the key points of this document", icon: ListChecks },
  { label: "Extract tables", message: "Extract the tables from this document", icon: Table2 },
];

const CHIP =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-elevated px-3 text-[0.8125rem] text-fg-muted transition-[background-color,color,border-color,scale] hover:border-border-strong hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95 disabled:pointer-events-none disabled:opacity-50";

type Props = {
  /** Sends a message as if the user typed it. */
  onSend: (message: string) => void;
  /** "Ask a question": puts the cursor in the message box. */
  onAsk: () => void;
  disabled: boolean;
};

/** One-click jobs for the attached file, shown once it is ready. */
export function QuickActions({ onSend, onAsk, disabled }: Props) {
  const { file } = useActiveFile();
  if (file?.status !== "ready") return null;

  return (
    <div role="group" aria-label="File actions" className="flex animate-enter flex-wrap gap-2">
      {ACTIONS.map(({ label, message, icon: Icon }) => (
        <button
          key={label}
          type="button"
          className={CHIP}
          disabled={disabled}
          onClick={() => onSend(message)}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          {label}
        </button>
      ))}
      <button type="button" className={CHIP} onClick={onAsk}>
        <MessageCircleQuestion className="size-3.5" aria-hidden="true" />
        Ask a question
      </button>
    </div>
  );
}
