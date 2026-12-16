import { SegmentedControl } from "../../../../shared/components/SegmentedControl";
import { Select } from "../../../../shared/components/Select";
import { TextField } from "../../../../shared/components/TextField";
import { Toggle } from "../../../../shared/components/Toggle";
import type { LearningSettings } from "../../../../shared/types/api";
import type { GroupSaver } from "../../hooks/useSettings";
import { FORMAT_OPTIONS, LEVEL_OPTIONS, THEME_OPTIONS } from "../../options";

const LENGTHS = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "detailed", label: "Detailed" },
] as const;

const LANGUAGES = [
  { value: "auto", label: "Same as my question" },
  { value: "english", label: "English" },
  { value: "filipino", label: "Filipino" },
  { value: "taglish", label: "Taglish" },
];

type Props = { learning: LearningSettings; save: GroupSaver<"learning"> };

/** How answers explain things: level, analogies, length, language and extra sections. */
export function LearningTab({ learning, save }: Props) {
  return (
    <>
      <SegmentedControl
        label="Explanation level"
        value={learning.level}
        options={LEVEL_OPTIONS}
        onChange={(level) => save({ level })}
      />
      <Select
        label="Scenario theme"
        value={learning.theme}
        options={THEME_OPTIONS}
        onChange={(theme) => save({ theme: theme as LearningSettings["theme"] })}
        hint="Where the real-life examples come from. Auto picks what fits best."
      />
      {learning.theme === "custom" && (
        <TextField
          key={learning.custom_theme}
          label="Custom theme"
          value={learning.custom_theme}
          maxLength={80}
          placeholder="e.g. Mobile Legends, volleyball"
          onCommit={(custom_theme) => save({ custom_theme })}
        />
      )}
      <Select
        label="Answer format"
        value={learning.answer_format}
        options={FORMAT_OPTIONS}
        onChange={(format) => save({ answer_format: format as LearningSettings["answer_format"] })}
        hint="Lesson: sections, scenario and quiz. Plain chat: a normal reply. Auto: a lesson for real questions, a short reply for small talk."
      />
      <SegmentedControl
        label="Answer length"
        value={learning.length}
        options={[...LENGTHS]}
        onChange={(length) => save({ length })}
      />
      <Select
        label="Answer language"
        value={learning.answer_language}
        options={LANGUAGES}
        onChange={(value) =>
          save({ answer_language: value as LearningSettings["answer_language"] })
        }
      />
      <Toggle
        label="Always include a real-life scenario"
        checked={learning.always_scenario}
        onChange={(always_scenario) => save({ always_scenario })}
        hint="Off: only when an example really helps."
      />
      <Toggle
        label="Show the outline"
        checked={learning.outline}
        onChange={(outline) => save({ outline })}
      />
      <Toggle
        label="“Check your understanding” quiz"
        checked={learning.quiz}
        onChange={(quiz) => save({ quiz })}
        hint="One small question with a hidden answer at the end."
      />
      <Toggle
        label="Key terms glossary"
        checked={learning.glossary}
        onChange={(glossary) => save({ glossary })}
        hint="A small table of the hard words at the end."
      />
      <Toggle
        label="Follow-up suggestions"
        checked={learning.follow_ups}
        onChange={(follow_ups) => save({ follow_ups })}
        hint="Three “Ask next” questions under each answer."
      />
      <Toggle
        label="“Explain simpler” button"
        checked={learning.explain_simpler}
        onChange={(explain_simpler) => save({ explain_simpler })}
        hint="Re-explains an answer one level easier, with a new example."
      />
    </>
  );
}
