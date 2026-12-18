import { SegmentedControl } from "../../../../shared/components/SegmentedControl";
import { Toggle } from "../../../../shared/components/Toggle";
import type { AppearanceSettings } from "../../../../shared/types/api";
import type { GroupSaver } from "../../hooks/useSettings";
import { AppearancePicker } from "../AppearancePicker";

const FONT_SIZES = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "xlarge", label: "Extra large" },
] as const;

const FONTS = [
  { value: "default", label: "Default" },
  { value: "dyslexic", label: "Dyslexia-friendly" },
] as const;

const SPACING = [
  { value: "normal", label: "Normal" },
  { value: "relaxed", label: "Relaxed" },
] as const;

const PANE = [
  { value: "right", label: "Right" },
  { value: "bottom", label: "Bottom" },
  { value: "hidden", label: "Hidden" },
] as const;

type Props = {
  appearance: AppearanceSettings;
  save: GroupSaver<"appearance">;
};

/** Theme, reading comfort and layout. */
export function AppearanceTab({ appearance, save }: Props) {
  return (
    <>
      <AppearancePicker />
      <SegmentedControl
        label="Font size"
        value={appearance.font_size}
        options={[...FONT_SIZES]}
        onChange={(font_size) => save({ font_size })}
      />
      <SegmentedControl
        label="Reading font"
        value={appearance.reading_font}
        options={[...FONTS]}
        onChange={(reading_font) => save({ reading_font })}
      />
      <SegmentedControl
        label="Line spacing"
        value={appearance.line_spacing}
        options={[...SPACING]}
        onChange={(line_spacing) => save({ line_spacing })}
      />
      <SegmentedControl
        label="Grammar Checker pane"
        value={appearance.grammar_pane}
        options={[...PANE]}
        onChange={(grammar_pane) => save({ grammar_pane })}
      />
      <Toggle
        label="Read answers aloud"
        checked={appearance.read_aloud}
        onChange={(read_aloud) => save({ read_aloud })}
        hint="Adds a Listen button to each answer. Uses your computer's voices, offline."
      />
    </>
  );
}
