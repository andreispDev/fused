import { FileDown, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { IconButton } from "../../../shared/components/IconButton";
import { fieldClass, TextInput } from "../../../shared/components/TextInput";
import { cn } from "../../../shared/lib/cn";
import type { DocTemplate } from "../../../shared/types/api";
import { useTemplateFill } from "../hooks/useTemplates";
import { FieldMarker } from "./FieldMarker";

type Props = { template: DocTemplate; onDelete: () => void };

/** Fill a template's fields (yourself, or the Writer from a sentence) and download the Word file. */
export function TemplateFiller({ template, onDelete }: Props) {
  const fill = useTemplateFill(template.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [request, setRequest] = useState("");
  const hasFields = template.fields.length > 0;

  const askWriter = async () => {
    const suggested = await fill.suggest(request);
    setValues((current) => ({ ...current, ...suggested }));
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-6 py-3">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">
          {template.name}
        </h2>
        <Button size="sm" disabled={!hasFields || fill.isFilling} onClick={() => fill.fill(values)}>
          <FileDown className="size-3.5" aria-hidden="true" />
          {fill.isFilling ? "Making…" : "Download Word"}
        </Button>
        <IconButton
          icon={Trash2}
          label="Delete template"
          size="sm"
          tone="danger"
          onClick={onDelete}
        />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
        {fill.error && <p className="text-sm text-danger">{fill.error}</p>}
        {hasFields ? (
          <section className="flex flex-col gap-3" aria-label="Fields">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
              Ask the Writer
              <textarea
                value={request}
                rows={3}
                maxLength={4000}
                onChange={(event) => setRequest(event.target.value)}
                placeholder="e.g. Leave request for Ana Cruz, 5 to 9 January, family event"
                className={cn(fieldClass, "h-auto resize-y py-2 leading-relaxed font-normal")}
              />
              <span className="text-xs font-normal text-fg-subtle">
                The Writer fills the fields it can from this. Names, dates and amounts you don't
                give stay empty.
              </span>
            </label>
            <Button
              variant="secondary"
              className="self-start"
              disabled={!request.trim() || fill.isSuggesting}
              onClick={() => void askWriter()}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              {fill.isSuggesting ? "Writing…" : "Fill with the Writer"}
            </Button>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-3">
              {template.fields.map((field) => (
                <label key={field} className="flex flex-col gap-1 text-xs text-fg-subtle">
                  {field}
                  <TextInput
                    value={values[field] ?? ""}
                    onChange={(event) => setValues({ ...values, [field]: event.target.value })}
                  />
                </label>
              ))}
            </div>
            <p className="text-xs text-fg-subtle">
              Empty fields stay as {"{{field}}"} in the file.
            </p>
          </section>
        ) : (
          <p className="text-sm text-fg-muted">
            This template has no {"{{fields}}"} yet. Mark the parts that change below.
          </p>
        )}
        <details className="group" open={!hasFields}>
          <summary className="cursor-pointer text-sm font-medium">Turn text into a field</summary>
          <div className="mt-3">
            <FieldMarker
              paragraphs={fill.paragraphs}
              onMark={(selected, field) => fill.mark({ selected, field })}
            />
          </div>
        </details>
      </div>
    </div>
  );
}
