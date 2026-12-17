import { TextCursorInput } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { TextInput } from "../../../shared/components/TextInput";

type Props = {
  paragraphs: string[];
  onMark: (selected: string, field: string) => Promise<unknown>;
};

const FIELD_NAME = /^[A-Za-z][\w .-]*$/;

/** Select text in the template's lines and name it: it becomes a {{field}} from then on. */
export function FieldMarker({ paragraphs, onMark }: Props) {
  const [selected, setSelected] = useState("");
  const [field, setField] = useState("");
  const pick = () => {
    const text = window.getSelection()?.toString().trim() ?? "";
    if (text && !text.includes("\n")) setSelected(text);
  };
  const isValid = selected !== "" && FIELD_NAME.test(field.trim());

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">
        Select the words that change each time (a name, a date), name the field, and press Make
        field. Pick text inside one line.
      </p>
      <ol
        aria-label="Template text"
        onMouseUp={pick}
        onKeyUp={pick}
        className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-border p-3 text-sm leading-relaxed select-text"
      >
        {paragraphs.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-fg-subtle">
          Selected text
          <TextInput value={selected} onChange={(event) => setSelected(event.target.value)} />
        </label>
        <label className="flex w-44 flex-col gap-1 text-xs text-fg-subtle">
          Field name
          <TextInput
            value={field}
            maxLength={40}
            placeholder="e.g. employee name"
            onChange={(event) => setField(event.target.value)}
          />
        </label>
        <Button
          variant="secondary"
          disabled={!isValid}
          onClick={() =>
            void onMark(selected, field.trim()).then(() => {
              setSelected("");
              setField("");
            })
          }
        >
          <TextCursorInput className="size-4" aria-hidden="true" />
          Make field
        </Button>
      </div>
    </div>
  );
}
