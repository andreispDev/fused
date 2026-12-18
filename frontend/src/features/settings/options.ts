import type {
  AnswerFormat,
  AnswerLanguage,
  AnswerLength,
  ExplanationLevel,
  ScenarioTheme,
} from "../../shared/types/api";

/** Choices shown in Settings and in the chat's level/theme picker (one source of labels). */
export const LEVEL_OPTIONS: { value: ExplanationLevel; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "standard", label: "Standard" },
  { value: "expert", label: "Expert" },
];

export const THEME_OPTIONS: { value: ScenarioTheme; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "basketball", label: "Basketball" },
  { value: "gaming", label: "Gaming" },
  { value: "cooking", label: "Cooking" },
  { value: "school", label: "School" },
  { value: "everyday", label: "Everyday life" },
  { value: "custom", label: "Custom…" },
];

export const FORMAT_OPTIONS: { value: AnswerFormat; label: string }[] = [
  { value: "auto", label: "Auto format" },
  { value: "lesson", label: "Lesson" },
  { value: "plain", label: "Plain chat" },
];

export const LANGUAGE_OPTIONS: { value: AnswerLanguage; label: string }[] = [
  { value: "auto", label: "Same as my question" },
  { value: "english", label: "English" },
  { value: "filipino", label: "Tagalog" },
  { value: "taglish", label: "Taglish" },
  { value: "scenario_filipino", label: "English, scenario in Tagalog" },
];

export const LENGTH_OPTIONS: { value: AnswerLength; label: string }[] = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "detailed", label: "Elaborated" },
];

/** Comma-separated text ⇄ the personal dictionary list. */
export function parseWords(text: string): string[] {
  const words = text.split(",").map((word) => word.trim());
  return [...new Set(words.filter((word) => word !== ""))];
}
