import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { FileDown, Printer, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../shared/components/Button";
import { IconButton } from "../../../shared/components/IconButton";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { printHtml } from "../../../shared/lib/printHtml";
import type { Letter } from "../../../shared/types/api";
import { useExport } from "../hooks/useExport";
import { useLetterDraft } from "../letterDraftStore";
import { applyText, textMapOf } from "../lib/textMap";
import { EditorToolbar } from "./EditorToolbar";

const SAVE_AFTER_MS = 800;
const MAX_TITLE = 120; // core/constants.py MAX_DOCUMENT_TITLE
const EXTENSIONS = [StarterKit.configure({ link: false })];

type Props = {
  letter: Letter;
  onSave: (changes: { title?: string; html?: string }) => void;
  onDelete: () => void;
};

/** Write a letter with styles; it saves itself, and the grammar pane checks and fixes it. */
export function LetterEditor({ letter, onSave, onDelete }: Props) {
  const setDraft = useLetterDraft((state) => state.setDraft);
  const draft = useLetterDraft((state) => state.draft);
  const [title, setTitle] = useState(letter.title);
  const [html, setHtml] = useState(letter.html);
  const synced = useRef(""); // the text the grammar pane last got from the editor
  const saved = useRef(letter.html);
  const settled = useDebounce(html, SAVE_AFTER_MS);
  const exporter = useExport();

  const share = (editor: Editor) => {
    synced.current = textMapOf(editor.state.doc).text;
    setDraft(synced.current);
  };
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: letter.html,
    editorProps: {
      attributes: {
        class: "markdown min-h-full px-8 py-6 outline-none",
        "aria-label": "Letter text",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onCreate: ({ editor: created }) => share(created),
    onUpdate: ({ editor: changed }) => {
      share(changed);
      setHtml(changed.getHTML());
    },
  });

  // A fix applied in the grammar pane changes the draft: put just that change in the letter.
  useEffect(() => {
    if (!editor || draft === synced.current) return;
    synced.current = draft;
    applyText(editor, draft);
  }, [draft, editor]);

  useEffect(() => {
    if (settled === saved.current) return;
    saved.current = settled;
    onSave({ html: settled });
  }, [settled, onSave]);

  const latest = useRef(html);
  latest.current = html;
  useEffect(
    () => () => {
      if (latest.current !== saved.current) onSave({ html: latest.current });
      setDraft("");
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps -- only when the letter closes
  );

  if (!editor) return null;
  const name = title.trim() || "Letter";
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-6 py-3">
        <input
          aria-label="Letter title"
          value={title}
          maxLength={MAX_TITLE}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => title !== letter.title && onSave({ title })}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="min-w-0 flex-1 bg-transparent text-base font-semibold tracking-tight outline-none placeholder:text-fg-subtle"
          placeholder="Untitled letter"
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={exporter.isSaving}
          onClick={() => exporter.word(name, editor.getHTML())}
        >
          <FileDown className="size-3.5" aria-hidden="true" />
          Word
        </Button>
        <Button size="sm" variant="secondary" onClick={() => printHtml(name, editor.getHTML())}>
          <Printer className="size-3.5" aria-hidden="true" />
          Print or PDF
        </Button>
        <IconButton
          icon={Trash2}
          label="Delete letter"
          size="sm"
          tone="danger"
          onClick={onDelete}
        />
      </div>
      <div className="border-b border-border px-5 py-1.5">
        <EditorToolbar editor={editor} />
      </div>
      {exporter.error && <p className="px-6 pt-2 text-sm text-danger">{exporter.error}</p>}
      <div className="min-h-0 flex-1 overflow-y-auto" onClick={() => editor.commands.focus()}>
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}
