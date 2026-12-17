import { Paperclip } from "lucide-react";
import { useRef } from "react";
import { Button } from "../../../shared/components/Button";
import { ACCEPTED_FILE_TYPES, FileChip } from "../../files";
import { useProjectFiles } from "../hooks/useProject";

/** Files shared with every Reader chat of the project. */
export function ProjectFilesTab({ folderId }: { folderId: string }) {
  const shared = useProjectFiles(folderId);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">
        Chats in this folder with the Reader role answer from these files, together with their own
        files. Other roles don't use them.
      </p>
      <input
        ref={input}
        type="file"
        aria-label="Choose files to share with the project"
        multiple
        hidden
        accept={ACCEPTED_FILE_TYPES}
        onChange={(event) => {
          const picked = [...(event.target.files ?? [])];
          event.target.value = "";
          if (picked.length > 0) shared.upload(picked);
        }}
      />
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={shared.isUploading}
        onClick={() => input.current?.click()}
      >
        <Paperclip className="size-4" aria-hidden="true" />
        {shared.isUploading ? "Adding…" : "Add files"}
      </Button>
      {shared.files.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Shared files">
          {shared.files.map((file) => (
            <li key={file.id}>
              <FileChip
                name={file.original_name}
                file={file}
                onRemove={() => shared.remove(file.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-fg-subtle">No shared files yet.</p>
      )}
      {shared.error && <p className="text-sm text-danger">{shared.error}</p>}
    </div>
  );
}
