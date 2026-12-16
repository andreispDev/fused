import { SegmentedControl } from "../../../../shared/components/SegmentedControl";
import { Select } from "../../../../shared/components/Select";
import { Slider } from "../../../../shared/components/Slider";
import { TextField } from "../../../../shared/components/TextField";
import { Toggle } from "../../../../shared/components/Toggle";
import type { GrammarSettings } from "../../../../shared/types/api";
import type { GroupSaver } from "../../hooks/useSettings";
import { parseWords } from "../../options";

const CHECK_MODES = [
  { value: "typing", label: "While typing" },
  { value: "button", label: "When I press Check" },
  { value: "before_send", label: "Before sending" },
] as const;

const STRICTNESS = [
  { value: "basic", label: "Basic" },
  { value: "full", label: "Full" },
] as const;

const VARIANTS = [
  { value: "us", label: "US" },
  { value: "uk", label: "UK" },
  { value: "ph", label: "Philippine" },
] as const;

const TONES = [
  { value: "off", label: "Off (keep my tone)" },
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
  { value: "friendly", label: "Friendly" },
];

type Props = { grammar: GrammarSettings; save: GroupSaver<"grammar"> };

/** The English grammar pane: when it checks, how much it fixes, and words to leave alone. */
export function GrammarTab({ grammar, save }: Props) {
  const words = grammar.dictionary.join(", ");
  return (
    <>
      <Toggle
        label="Grammar checker"
        checked={grammar.enabled}
        onChange={(enabled) => save({ enabled })}
        hint="Checks what you type. English only."
      />
      <SegmentedControl
        label="Check"
        value={grammar.check_mode}
        options={[...CHECK_MODES]}
        onChange={(check_mode) => save({ check_mode })}
      />
      {grammar.check_mode === "typing" && (
        <Slider
          key={grammar.delay_ms}
          label="Typing delay"
          value={grammar.delay_ms}
          min={300}
          max={1500}
          step={100}
          format={(ms) => `${ms} ms`}
          hint="How long to wait after you stop typing."
          onCommit={(delay_ms) => save({ delay_ms })}
        />
      )}
      <SegmentedControl
        label="Strictness"
        value={grammar.strictness}
        options={[...STRICTNESS]}
        onChange={(strictness) => save({ strictness })}
      />
      <p className="-mt-4 text-xs leading-relaxed text-fg-subtle">
        Basic: grammar and spelling. Full: also style, clarity and word choice.
      </p>
      <SegmentedControl
        label="English variant"
        value={grammar.english_variant}
        options={[...VARIANTS]}
        onChange={(english_variant) => save({ english_variant })}
      />
      <Select
        label="Tone suggestion"
        value={grammar.tone}
        options={TONES}
        onChange={(tone) => save({ tone: tone as GrammarSettings["tone"] })}
      />
      <Toggle
        label="Explain each correction simply"
        checked={grammar.explain}
        onChange={(explain) => save({ explain })}
        hint="A one-line “why” in plain words."
      />
      <Toggle
        label="Also check AI answers"
        checked={grammar.check_answers}
        onChange={(check_answers) => save({ check_answers })}
        hint="Adds a “Check grammar” button to each answer."
      />
      <TextField
        key={words}
        label="Personal dictionary"
        value={words}
        placeholder="e.g. MLBB, Andrei, sana all"
        hint="Names and slang to leave alone, separated by commas."
        onCommit={(text) => save({ dictionary: parseWords(text) })}
      />
    </>
  );
}
