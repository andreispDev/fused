import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };
type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

/** A row of mutually exclusive choices (radio buttons), with a thumb that slides to the choice. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  const name = useId();
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="relative grid auto-cols-fr grid-flow-col rounded-[9px] bg-muted p-0.5">
        <span
          aria-hidden="true"
          className="absolute inset-y-0.5 left-0.5 rounded-[7px] bg-control shadow-mac transition-[translate] duration-300 ease-(--ease-spring)"
          style={{
            width: `calc((100% - 0.25rem) / ${options.length})`,
            translate: `${index * 100}% 0`,
          }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "relative flex cursor-pointer items-center justify-center gap-1.5 rounded-[7px] px-3 py-1 text-[0.8125rem] text-fg-muted transition-colors duration-200",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring hover:text-fg",
              option.value === value && "font-medium text-fg",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.icon}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
