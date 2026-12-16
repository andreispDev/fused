import { Slider as RadixSlider } from "radix-ui";
import { useId, useState, type ReactNode } from "react";
import { Field } from "./Field";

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

/** A slider that shows its value and reports it when the user is done. */
export function Slider({ label, value, min, max, step, format, hint, onCommit }: Props) {
  const labelId = useId();
  const [draft, setDraft] = useState(value);
  const aside = (
    <span className="font-mono text-sm text-fg-muted tabular-nums">{format(draft)}</span>
  );

  return (
    <Field label={label} labelId={labelId} hint={hint} aside={aside}>
      <RadixSlider.Root
        min={min}
        max={max}
        step={step}
        value={[draft]}
        onValueChange={([next]) => next !== undefined && setDraft(next)}
        onValueCommit={([next]) => next !== undefined && next !== value && onCommit(next)}
        className="relative flex h-5 w-full touch-none items-center select-none"
      >
        <RadixSlider.Track className="relative h-1 grow overflow-hidden rounded-full bg-border">
          <RadixSlider.Range className="absolute h-full bg-primary" />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          aria-labelledby={labelId}
          aria-valuetext={format(draft)}
          className="block size-4 rounded-full border border-border-strong bg-white shadow-mac transition-[scale] hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </RadixSlider.Root>
    </Field>
  );
}
