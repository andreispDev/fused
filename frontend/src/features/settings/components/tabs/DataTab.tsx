import { Download, Upload } from "lucide-react";
import { useRef } from "react";
import { Button } from "../../../../shared/components/Button";
import { useDataActions } from "../../hooks/useDataActions";
import { ConfirmAction } from "./ConfirmAction";

/** Delete chats or files, and export or import settings as a JSON file. */
export function DataTab() {
  const { clearChats, clearFiles, importing, exportSettings } = useDataActions();
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <>
      <ConfirmAction
        label="Clear all conversations"
        description="Deletes every chat, its messages and its file."
        confirmText="Delete all conversations? This can't be undone."
        onConfirm={() => clearChats.mutate()}
        isPending={clearChats.isPending}
        done={clearChats.isSuccess ? "All conversations were deleted." : null}
        error={clearChats.error?.message ?? null}
      />
      <ConfirmAction
        label="Delete all files"
        description="Deletes every imported file and its search index. Chats stay."
        confirmText="Delete all files and indexes? This can't be undone."
        onConfirm={() => clearFiles.mutate()}
        isPending={clearFiles.isPending}
        done={clearFiles.isSuccess ? "All files were deleted." : null}
        error={clearFiles.error?.message ?? null}
      />
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium">Settings file</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => void exportSettings()}>
            <Download className="size-3.5" aria-hidden="true" />
            Export settings
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>
            <Upload className="size-3.5" aria-hidden="true" />
            Import settings
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Settings file to import"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importing.mutate(file);
              event.target.value = ""; // the same file can be picked again
            }}
          />
        </div>
        {(importing.isSuccess || importing.error) && (
          <p
            role="status"
            className={importing.error ? "text-sm text-danger" : "text-sm text-fg-muted"}
          >
            {importing.error?.message ?? "Settings imported."}
          </p>
        )}
        <p className="text-xs leading-relaxed text-fg-subtle">
          To save a chat, use Export in the chat header.
        </p>
      </div>
    </>
  );
}
