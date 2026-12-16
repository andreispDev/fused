import {
  ListChecks,
  MessageCircleQuestion,
  ScrollText,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { useActiveFile } from "../hooks/useActiveFile";
import { Chip } from "../../../shared/components/Chip";

// The backend's intent check (services/intent_classifier.py) turns these into whole-file jobs.
const ACTIONS: { label: string; message: string; icon: LucideIcon }[] = [
  { label: "Summarize", message: "Summarize this document", icon: ScrollText },
  { label: "Key points", message: "List the key points of this document", icon: ListChecks },
  { label: "Extract tables", message: "Extract the tables from this document", icon: Table2 },
];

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
        <Chip key={label} icon={Icon} disabled={disabled} onClick={() => onSend(message)}>
          {label}
        </Chip>
      ))}
      <Chip icon={MessageCircleQuestion} onClick={onAsk}>
        Ask a question
      </Chip>
    </div>
  );
}
