import { RadioGroup } from "radix-ui";
import { useId, type ReactNode } from "react";

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };
type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

/** A row of mutually exclusive choices (radio buttons drawn as one segmented bar). */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-medium text-fg">
        {label}
      </span>
      <RadioGroup.Root
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next) => onChange(next as T)}
        orientation="horizontal"
        className="grid h-8 auto-cols-fr grid-flow-col gap-0.5 rounded-lg bg-muted p-0.5"
      >
        {options.map((option) => (
          <RadioGroup.Item
            key={option.value}
            value={option.value}
            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md px-2 text-chip text-fg-muted transition-[color,background-color,box-shadow] hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[state=checked]:bg-elevated data-[state=checked]:font-medium data-[state=checked]:text-fg data-[state=checked]:shadow-mac"
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
}
