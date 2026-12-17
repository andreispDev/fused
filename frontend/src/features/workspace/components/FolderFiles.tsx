import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Checkbox } from "../../../shared/components/Checkbox";
import { TextInput } from "../../../shared/components/TextInput";
import { cn } from "../../../shared/lib/cn";
import type { FolderFile } from "../../../shared/types/api";

export const MAX_CHANGE_FILES = 3;

type Props = { files: FolderFile[]; chosen: string[]; onChoose: (paths: string[]) => void };

/** The folder's files; up to three text files can be chosen for a change. */
export function FolderFiles({ files, chosen, onChoose }: Props) {
  const [filter, setFilter] = useState("");
  const shown = files.filter((file) => file.path.toLowerCase().includes(filter.toLowerCase()));
  const toggle = (path: string, on: boolean) =>
    onChoose(on ? [...chosen, path] : chosen.filter((p) => p !== path));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <TextInput
        aria-label="Filter files"
        placeholder="Filter files"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto" aria-label="Folder files">
        {shown.map((file) => {
          const isChosen = chosen.includes(file.path);
          const canChoose = file.editable && (isChosen || chosen.length < MAX_CHANGE_FILES);
          return (
            <li
              key={file.id}
              title={file.error_msg ?? file.path}
              className={cn(
                "flex h-8 items-center gap-2 rounded-lg px-2 text-sm",
                isChosen && "bg-muted",
              )}
            >
              {canChoose ? (
                <Checkbox
                  label={`Choose ${file.path}`}
                  checked={isChosen}
                  onChange={(on) => toggle(file.path, on)}
                />
              ) : (
                <span className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{file.path}</span>
              <FileState file={file} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FileState({ file }: { file: FolderFile }) {
  if (file.status === "error") return <span className="text-xs text-danger">Not read</span>;
  if (file.status !== "ready")
    return (
      <LoaderCircle
        className="size-3.5 shrink-0 animate-spin text-fg-subtle"
        aria-label={`Reading ${file.path}`}
      />
    );
  if (!file.editable) return <span className="text-xs text-fg-subtle">Read only</span>;
  return null;
}
