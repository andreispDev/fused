import { Slider as UiSlider } from "@chakra-ui/react";
import { useState, type ReactNode } from "react";

type Props = {
  label: string;
  /** The saved value. Give the slider `key={value}` so outside changes reset the draft. */
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  hint?: ReactNode;
  /** Called once when the user lets go (not on every step), so settings save once. */
  onCommit: (value: number) => void;
};

/** A Saas UI slider that shows its value and reports it when the user is done. */
export function Slider({ label, value, min, max, step, format, hint, onCommit }: Props) {
  const [draft, setDraft] = useState(value);

  return (
    <UiSlider.Root
      size="sm"
      min={min}
      max={max}
      step={step}
      value={[draft]}
      onValueChange={(event) => setDraft(event.value[0] ?? draft)}
      onValueChangeEnd={(event) => {
        const next = event.value[0];
        if (next !== undefined && next !== value) onCommit(next);
      }}
      getAriaValueText={(details) => format(details.value)}
      display="flex"
      flexDirection="column"
      gap={2}
    >
      <div className="flex items-baseline justify-between gap-3">
        <UiSlider.Label fontSize="sm" fontWeight="medium">
          {label}
        </UiSlider.Label>
        <UiSlider.ValueText className="font-mono text-sm text-fg-muted tabular-nums">
          {format(draft)}
        </UiSlider.ValueText>
      </div>
      <UiSlider.Control>
        <UiSlider.Track>
          <UiSlider.Range />
        </UiSlider.Track>
        <UiSlider.Thumb index={0}>
          <UiSlider.HiddenInput />
        </UiSlider.Thumb>
      </UiSlider.Control>
      {hint && <p className="text-xs leading-relaxed text-fg-subtle">{hint}</p>}
    </UiSlider.Root>
  );
}
