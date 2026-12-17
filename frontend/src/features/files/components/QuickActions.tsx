import { MessageCircleQuestion } from "lucide-react";
import { Chip } from "../../../shared/components/Chip";
import { FILE_JOBS } from "../fileJobs";
import { useChatFiles } from "../hooks/useChatFiles";

type Props = {
  /** Sends a message as if the user typed it. */
  onSend: (message: string) => void;
  /** "Ask a question": puts the cursor in the message box. */
  onAsk: () => void;
  disabled: boolean;
};

/** One-click jobs on the chat's files (all of them), shown once one is ready. */
export function QuickActions({ onSend, onAsk, disabled }: Props) {
  const { files } = useChatFiles();
  if (!files.some((file) => file.status === "ready")) return null;
  const target = files.length > 1 ? "all the documents" : "this document";

  return (
    <div role="group" aria-label="File actions" className="flex animate-enter flex-wrap gap-2">
      {FILE_JOBS.map(({ label, message, icon }) => (
        <Chip key={label} icon={icon} disabled={disabled} onClick={() => onSend(message(target))}>
          {label}
        </Chip>
      ))}
      <Chip icon={MessageCircleQuestion} onClick={onAsk}>
        Ask a question
      </Chip>
    </div>
  );
}
