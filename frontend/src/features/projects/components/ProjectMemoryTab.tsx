import { MessageSquareText, Pencil, Pin, PinOff, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "../../../shared/components/Button";
import { IconButton } from "../../../shared/components/IconButton";
import { InlineNameInput } from "../../../shared/components/InlineNameInput";
import { TextInput } from "../../../shared/components/TextInput";
import type { MemoryFact } from "../../../shared/types/api";
import { useSettings } from "../../settings";
import { useProjectMemory } from "../hooks/useProject";

const MAX_FACT_LENGTH = 300; // core/constants.py PROJECT_FACT_MAX_CHARS

/** What the project remembers: learned from its chats, or typed here. */
type Props = { folderId: string; onOpenChat: (conversationId: string) => void };

export function ProjectMemoryTab({ folderId, onOpenChat }: Props) {
  const memory = useProjectMemory(folderId);
  const learning = useSettings().settings?.model.remember_me ?? true;
  const [draft, setDraft] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    await memory.add(draft.trim());
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">
        When you tell a chat in this folder something ("James Yap is my friend"), every chat in the
        folder knows it. Pinned facts are used with every question; the others when they match.
      </p>
      {!learning && (
        <p className="text-xs text-warning">
          Learning is off. Turn on "Remember me across chats" in Settings, Model, to learn from
          chats. Facts you add here are still used.
        </p>
      )}
      <form className="flex gap-2" onSubmit={(event) => void submit(event)}>
        <TextInput
          aria-label="New fact"
          value={draft}
          maxLength={MAX_FACT_LENGTH}
          placeholder="Add a fact, e.g. The exam is on 3 March."
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!draft.trim()}>
          Add
        </Button>
      </form>
      {memory.facts.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-label="Project memory">
          {memory.facts.map((fact) => (
            <FactRow key={fact.id} fact={fact} memory={memory} onOpenChat={onOpenChat} />
          ))}
        </ul>
      ) : (
        <p className="text-xs text-fg-subtle">Nothing remembered yet.</p>
      )}
      {memory.error && <p className="text-sm text-danger">{memory.error}</p>}
    </div>
  );
}

type RowProps = {
  fact: MemoryFact;
  memory: ReturnType<typeof useProjectMemory>;
  onOpenChat: (conversationId: string) => void;
};

function FactRow({ fact, memory, onOpenChat }: RowProps) {
  const source = fact.source_conversation_id;
  const [isEditing, setIsEditing] = useState(false);
  if (isEditing) {
    return (
      <li className="flex h-8 items-center">
        <InlineNameInput
          initial={fact.text}
          label="Fact"
          maxLength={MAX_FACT_LENGTH}
          onSave={(text) => {
            memory.edit(fact.id, text);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-1 rounded-lg bg-muted py-1 pr-1 pl-3 text-sm">
      <span className="min-w-0 flex-1">{fact.text}</span>
      {source && (
        <IconButton
          icon={MessageSquareText}
          size="sm"
          label={`Open the chat it was learned in: ${fact.text}`}
          onClick={() => onOpenChat(source)}
        />
      )}
      <IconButton
        icon={fact.pinned ? PinOff : Pin}
        size="sm"
        label={fact.pinned ? `Unpin: ${fact.text}` : `Pin: ${fact.text}`}
        aria-pressed={fact.pinned}
        onClick={() => memory.pin(fact.id, !fact.pinned)}
      />
      <IconButton
        icon={Pencil}
        size="sm"
        label={`Edit: ${fact.text}`}
        onClick={() => setIsEditing(true)}
      />
      <IconButton
        icon={X}
        size="sm"
        label={`Forget: ${fact.text}`}
        onClick={() => memory.forget(fact.id)}
      />
    </li>
  );
}
