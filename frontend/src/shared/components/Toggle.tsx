import { Switch } from "radix-ui";
import { useId, type ReactNode } from "react";

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
  disabled?: boolean;
};

/** An on/off switch with its label and an optional hint under it. */
export function Toggle({ label, checked, onChange, hint, disabled = false }: Props) {
  const id = useId();
  return (
    <div className="flex w-full items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {label}
        </label>
        {hint && <div className="text-xs leading-relaxed text-fg-subtle">{hint}</div>}
      </div>
      <Switch.Root
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        className="peer mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-border-strong p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 data-[state=checked]:bg-primary"
      >
        <Switch.Thumb className="block size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-(--ease-spring) data-[state=checked]:translate-x-4 data-[state=checked]:bg-primary-fg" />
      </Switch.Root>
    </div>
  );
}
