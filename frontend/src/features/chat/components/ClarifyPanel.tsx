import {
  Check,
  ChevronDown,
  CircleHelp,
  Feather,
  Lightbulb,
  ListOrdered,
  Shapes,
  Sparkles,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import type { ClarityExtra } from "../../../shared/types/api";
import type { AskAgain } from "../api";

/** The choices, in the order they show. "simpler" is the Explain-simpler switch, not an extra. */
const CHOICES: { value: ClarityExtra | "simpler"; label: string; icon: LucideIcon }[] = [
  { value: "scenario", label: "Real-life scenario", icon: Lightbulb },
  { value: "table", label: "Table", icon: Table2 },
  { value: "steps", label: "Step-by-step", icon: ListOrdered },
  { value: "examples", label: "Examples", icon: Shapes },
  { value: "simpler", label: "Simpler words", icon: Feather },
  { value: "quiz", label: "Quiz me", icon: CircleHelp },
];

type Choice = (typeof CHOICES)[number]["value"];
type Props = { onExplainAgain: (again: AskAgain) => void };

/** "Make it clearer": folded into one small button; open it, pick what helps, explain again. */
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
    <details className="disclosure group -ml-2 animate-fade">
      <summary className="inline-flex h-7 cursor-pointer list-none items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-[background-color,color] select-none hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring group-open:text-fg [&::-webkit-details-marker]:hidden">
        <Sparkles className="size-3.5 fill-current" aria-hidden="true" />
        Make it clearer
        <ChevronDown
          className="size-3 transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <fieldset className="ml-2 flex flex-wrap items-center gap-1.5 pt-2">
        <legend className="sr-only">Add to the explanation</legend>
        {CHOICES.map(({ value, label, icon: Icon }) => {
          const isOn = ticked.includes(value);
          return (
            <label
              key={value}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs text-fg-muted transition-[background-color,color,scale] select-none hover:text-fg active:scale-95 has-checked:bg-primary has-checked:text-primary-fg has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={isOn}
                onChange={() => toggle(value)}
              />
              {isOn ? (
                <Check className="size-3.5 animate-fade" aria-hidden="true" />
              ) : (
                <Icon className="size-3.5" aria-hidden="true" />
              )}
              {label}
            </label>
          );
        })}
        <button
          type="button"
          disabled={ticked.length === 0}
          onClick={explainAgain}
          className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-fg transition-[opacity,color,scale] hover:underline focus-visible:outline-2 focus-visible:outline-ring active:scale-95 disabled:pointer-events-none disabled:opacity-40"
        >
          Explain again <span aria-hidden="true">→</span>
        </button>
      </fieldset>
    </details>
  );
}
