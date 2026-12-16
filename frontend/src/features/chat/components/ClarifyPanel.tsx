import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import type { ClarityExtra } from "../../../shared/types/api";
import type { AskAgain } from "../api";

/** The boxes, in the order they show. "simpler" is the Explain-simpler switch, not an extra. */
const CHOICES: { value: ClarityExtra | "simpler"; label: string }[] = [
  { value: "scenario", label: "Real-life scenario" },
  { value: "table", label: "Table" },
  { value: "steps", label: "Step-by-step" },
  { value: "examples", label: "Examples" },
  { value: "simpler", label: "Simpler words" },
  { value: "quiz", label: "Quiz me" },
];

type Choice = (typeof CHOICES)[number]["value"];
type Props = { onExplainAgain: (again: AskAgain) => void };

/** "Make it clearer": tick what helps, then the same question is answered again with it. */
export function ClarifyPanel({ onExplainAgain }: Props) {
  const [ticked, setTicked] = useState<Choice[]>([]);
  const toggle = (value: Choice) =>
    setTicked((now) => (now.includes(value) ? now.filter((v) => v !== value) : [...now, value]));
  const explainAgain = () => {
    const extras = ticked.filter((value): value is ClarityExtra => value !== "simpler");
    onExplainAgain({ simpler: ticked.includes("simpler"), extras });
    setTicked([]);
  };

  return (
    <fieldset className="flex animate-enter flex-col gap-2 rounded-xl border border-border p-3">
      <legend className="px-1 text-xs font-medium text-fg-subtle">Make it clearer</legend>
      <div className="flex flex-wrap gap-1.5">
        {CHOICES.map(({ value, label }) => (
          <label
            key={value}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[0.8125rem] text-fg-muted transition-[background-color,color,border-color] select-none hover:bg-muted hover:text-fg has-checked:border-border-strong has-checked:bg-muted has-checked:text-fg has-focus-visible:outline-2 has-focus-visible:outline-ring"
          >
            <input
              type="checkbox"
              className="size-3.5 accent-primary"
              checked={ticked.includes(value)}
              onChange={() => toggle(value)}
            />
            {label}
          </label>
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        className="self-start"
        disabled={ticked.length === 0}
        onClick={explainAgain}
      >
        <Sparkles className="size-3.5" aria-hidden="true" />
        Explain again
      </Button>
    </fieldset>
  );
}
