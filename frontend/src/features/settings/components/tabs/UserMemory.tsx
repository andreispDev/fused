import { X } from "lucide-react";
import { Button } from "../../../../shared/components/Button";
import { IconButton } from "../../../../shared/components/IconButton";
import { Toggle } from "../../../../shared/components/Toggle";
import { useUserMemory } from "../../hooks/useUserMemory";

type Props = { enabled: boolean; onToggle: (remember_me: boolean) => void };

/** "Remember me across chats": the switch and the facts the app keeps about the user. */
export function UserMemory({ enabled, onToggle }: Props) {
  const memory = useUserMemory();
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
      <Toggle
        label="Remember me across chats"
        checked={enabled}
        onChange={onToggle}
        hint={`When you tell it about yourself ("I'm Andrei", "I study nursing"), new chats know it too. Stored on this computer, encrypted while the PIN lock is on.`}
      />
      {memory.facts.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-label="Remembered facts">
          {memory.facts.map((fact, index) => (
            <li
              key={`${index}-${fact}`}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"
            >
              <span>{fact}</span>
              <IconButton
                icon={X}
                size="sm"
                label={`Forget: ${fact}`}
                disabled={memory.isBusy}
                onClick={() => memory.forget(index)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-fg-subtle">Nothing remembered yet.</p>
      )}
      {memory.facts.length > 1 && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="self-start"
          disabled={memory.isBusy}
          onClick={memory.forgetAll}
        >
          Forget everything
        </Button>
      )}
      {memory.error && <p className="text-sm text-danger">{memory.error}</p>}
    </div>
  );
}
