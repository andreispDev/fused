import { FileUp } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../../shared/components/Button";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { cn } from "../../../shared/lib/cn";
import { navRowClass } from "../../../shared/lib/ui";
import { useTemplates } from "../hooks/useTemplates";
import { TemplateFiller } from "./TemplateFiller";

/** Word templates on the left, the chosen one to fill on the right. */
export function TemplatesPanel() {
  const templates = useTemplates();
  const input = useRef<HTMLInputElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const open = templates.templates.find((t) => t.id === openId) ?? templates.templates[0] ?? null;

  const add = async (file: File) => setOpenId((await templates.upload(file)).id);

  return (
    <div className="flex h-full min-h-0">
      <div className="flex w-56 shrink-0 flex-col gap-2 border-r border-border p-3">
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Choose a Word template"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void add(file);
          }}
        />
        <Button
          variant="secondary"
          className="justify-center"
          disabled={templates.isUploading}
          onClick={() => input.current?.click()}
        >
          <FileUp className="size-4" aria-hidden="true" />
          {templates.isUploading ? "Adding…" : "Add a Word template"}
        </Button>
        {templates.error && <p className="text-xs text-danger">{templates.error}</p>}
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto" aria-label="Templates">
          {templates.templates.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                aria-current={template.id === open?.id}
                onClick={() => setOpenId(template.id)}
                className={cn(
                  navRowClass,
                  "w-full text-fg-muted hover:bg-muted hover:text-fg",
                  template.id === open?.id && "bg-muted font-medium text-fg",
                )}
              >
                <span className="truncate">{template.name}</span>
                <span className="ml-auto text-xs text-fg-subtle">{template.fields.length}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <TemplateFiller key={open.id} template={open} onDelete={() => setIsAsking(true)} />
      ) : (
        <p className="m-auto max-w-sm text-center text-sm text-fg-subtle">
          {templates.isLoading
            ? "Loading templates…"
            : "No templates yet. Add a Word file with {{placeholders}} such as {{name}}, or mark its fields after adding it."}
        </p>
      )}
      <ConfirmDialog
        title="Delete template?"
        message={`"${open?.name ?? ""}" will be deleted. Files you made from it are kept.`}
        confirmLabel="Delete template"
        isOpen={isAsking}
        onConfirm={() => {
          if (open) templates.remove(open.id);
          setOpenId(null);
          setIsAsking(false);
        }}
        onCancel={() => setIsAsking(false)}
      />
    </div>
  );
}
