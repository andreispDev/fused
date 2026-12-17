import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ActionButton } from "../../../shared/components/ActionButton";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import type { FileInfo } from "../../../shared/types/api";
import { FILE_JOBS } from "../fileJobs";
import { isFinished } from "../fileStatus";
import { useChatFiles } from "../hooks/useChatFiles";
import { FileChip } from "./FileChip";

type Props = {
  /** Files still being sent to the backend. */
  uploadingNames: string[];
  /** Runs a job ("Summarize ...") on one file only. */
  onFileJob: (message: string, fileId: string) => void;
  disabled: boolean;
};

function countText(files: FileInfo[], uploading: number) {
  const ready = files.filter((file) => file.status === "ready").length;
  const failed = files.filter((file) => file.status === "error").length;
  const busy = files.filter((file) => !isFinished(file.status)).length + uploading;
  const parts = [`${files.length + uploading} files`, `${ready} ready`];
  if (busy) parts.push(`${busy} still reading`);
  if (failed) parts.push(`${failed} couldn't be read`);
  return parts.join(" · ");
}

/** The chat's files above the message box, each with its status; remove one or all. */
export function ChatFileList({ uploadingNames, onFileJob, disabled }: Props) {
  const { files, remove, removeAll } = useChatFiles();
  const [isConfirming, setIsConfirming] = useState(false);
  const total = files.length + uploadingNames.length;
  if (total === 0) return null;
  const isMany = total > 1;

  const jobsFor = (file: FileInfo) =>
    isMany && file.status === "ready" && !disabled
      ? FILE_JOBS.map(({ label, icon, message }) => ({
          label,
          icon,
          onSelect: () => onFileJob(message(`"${file.original_name}"`), file.id),
        }))
      : undefined;

  return (
    <section aria-label="Files in this chat" className="flex flex-col gap-1.5">
      {isMany && (
        <div className="flex items-center gap-2 pl-1 text-xs text-fg-subtle">
          <span aria-live="polite">{countText(files, uploadingNames.length)}</span>
          {files.length > 1 && (
            <span className="ml-auto">
              <ActionButton
                icon={Trash2}
                label="Remove all"
                onClick={() => setIsConfirming(true)}
              />
            </span>
          )}
        </div>
      )}
      <ul className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
        {files.map((file) => (
          <li key={file.id} className="max-w-full min-w-0 sm:max-w-72">
            <FileChip
              name={file.original_name}
              file={file}
              onRemove={() => remove(file.id)}
              actions={jobsFor(file)}
            />
          </li>
        ))}
        {uploadingNames.map((name, index) => (
          <li key={`${index}:${name}`} className="max-w-full min-w-0 sm:max-w-72">
            <FileChip name={name} file={null} />
          </li>
        ))}
      </ul>
      <ConfirmDialog
        title="Remove all files?"
        message={`The ${files.length} files leave this chat. Your original files stay where they are, and so do the answers.`}
        confirmLabel="Remove all"
        isOpen={isConfirming}
        onConfirm={() => {
          setIsConfirming(false);
          removeAll();
        }}
        onCancel={() => setIsConfirming(false)}
      />
    </section>
  );
}
