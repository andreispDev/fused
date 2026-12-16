import { Paperclip } from "lucide-react";
import { useRef } from "react";
import { ACCEPTED_FILE_TYPES } from "../fileStatus";

type Props = { onFile: (file: File) => void; disabled?: boolean };

/** "Attach" pill in the chat input: pick a file to answer from. */
export function AttachButton({ onFile, disabled = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        title="Attach a file (PDF, Word, PowerPoint, Excel, CSV, picture, code or text)"
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[0.8125rem] text-fg-muted transition-[background-color,color,scale] hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95 disabled:pointer-events-none disabled:opacity-50"
      >
        <Paperclip className="size-3.5" aria-hidden="true" />
        Attach
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        className="hidden"
        aria-label="Choose a file to attach"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = ""; // picking the same file again still triggers onChange
        }}
      />
    </>
  );
}
