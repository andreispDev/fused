import { Check } from "lucide-react";
import { Checkbox as RadixCheckbox } from "radix-ui";

type Props = { label: string; checked: boolean; onChange: (checked: boolean) => void };

/** A square check box with a hidden label (the text next to it names it for screen readers). */
export function Checkbox({ label, checked, onChange }: Props) {
  return (
    <RadixCheckbox.Root
      aria-label={label}
      checked={checked}
      onCheckedChange={(state) => onChange(state === true)}
      className="grid size-4 shrink-0 place-items-center rounded-[5px] border border-border-strong bg-elevated transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-fg"
    >
      <RadixCheckbox.Indicator className="animate-fade">
        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}
