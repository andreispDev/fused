import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../../shared/lib/cn";

type Tool = {
  label: string;
  icon: LucideIcon;
  isActive?: (editor: Editor) => boolean;
  run: (editor: Editor) => void;
};

const TOOLS: Tool[][] = [
  [
    {
      label: "Bold (Ctrl+B)",
      icon: Bold,
      isActive: (e) => e.isActive("bold"),
      run: (e) => e.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic (Ctrl+I)",
      icon: Italic,
      isActive: (e) => e.isActive("italic"),
      run: (e) => e.chain().focus().toggleItalic().run(),
    },
    {
      label: "Underline (Ctrl+U)",
      icon: Underline,
      isActive: (e) => e.isActive("underline"),
      run: (e) => e.chain().focus().toggleUnderline().run(),
    },
  ],
  [
    {
      label: "Heading",
      icon: Heading2,
      isActive: (e) => e.isActive("heading", { level: 2 }),
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Subheading",
      icon: Heading3,
      isActive: (e) => e.isActive("heading", { level: 3 }),
      run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "Bulleted list",
      icon: List,
      isActive: (e) => e.isActive("bulletList"),
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      icon: ListOrdered,
      isActive: (e) => e.isActive("orderedList"),
      run: (e) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Quote",
      icon: Quote,
      isActive: (e) => e.isActive("blockquote"),
      run: (e) => e.chain().focus().toggleBlockquote().run(),
    },
  ],
  [
    { label: "Undo (Ctrl+Z)", icon: Undo2, run: (e) => e.chain().focus().undo().run() },
    { label: "Redo (Ctrl+Y)", icon: Redo2, run: (e) => e.chain().focus().redo().run() },
  ],
];

/** Text styles for the letter: bold, italic, underline, headings, lists, quote, undo. */
export function EditorToolbar({ editor }: { editor: Editor }) {
  // Re-render only when the styles at the cursor change, not on every key.
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => TOOLS.flat().map((tool) => tool.isActive?.(e) ?? false),
  });
  let index = -1;
  return (
    <div role="toolbar" aria-label="Text style" className="flex flex-wrap items-center gap-0.5">
      {TOOLS.map((group, groupIndex) => (
        <div
          key={groupIndex}
          className="flex items-center gap-0.5 border-r border-border pr-1 last:border-r-0"
        >
          {group.map((tool) => {
            index += 1;
            const isOn = active[index] ?? false;
            const Icon = tool.icon;
            return (
              <button
                key={tool.label}
                type="button"
                aria-label={tool.label}
                title={tool.label}
                aria-pressed={tool.isActive ? isOn : undefined}
                onClick={() => tool.run(editor)}
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring",
                  isOn && "bg-muted text-fg",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
