import type { ExplanationLevel, ScenarioTheme } from "../../shared/types/api";

/** Choices shown in Settings and in the chat's level/theme picker (one source of labels). */
export const LEVEL_OPTIONS: { value: ExplanationLevel; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "standard", label: "Standard" },
  { value: "expert", label: "Expert" },
];

export const THEME_OPTIONS: { value: ScenarioTheme; label: string }[] = [
  { value: "auto", label: "Auto (best fit)" },
  { value: "basketball", label: "Basketball" },
  { value: "gaming", label: "Gaming" },
  { value: "cooking", label: "Cooking" },
  { value: "school", label: "School" },
  { value: "everyday", label: "Everyday life" },
  { value: "custom", label: "Custom…" },
];

/** Comma-separated text ⇄ the personal dictionary list. */
export function parseWords(text: string): string[] {
  const words = text.split(",").map((word) => word.trim());
  return [...new Set(words.filter((word) => word !== ""))];
}
