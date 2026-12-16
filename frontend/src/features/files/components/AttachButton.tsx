import { Paperclip } from "lucide-react";
import { useRef } from "react";
import { ACCEPTED_FILE_TYPES } from "../fileStatus";
import { Chip } from "../../../shared/components/Chip";

type Props = { onFile: (file: File) => void; disabled?: boolean };

/** "Attach" pill in the chat input: pick a file to answer from. */
export function AttachButton({ onFile, disabled = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Chip
        icon={Paperclip}
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        title="Attach a file (PDF, Word, PowerPoint, Excel, CSV, picture, code or text)"
      >
        Attach
      </Chip>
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
