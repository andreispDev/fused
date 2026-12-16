import { Switch } from "@chakra-ui/react";
import type { ReactNode } from "react";

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
  disabled?: boolean;
};

/** An on/off switch (Saas UI), with its label and an optional hint under it. */
export function Toggle({ label, checked, onChange, hint, disabled = false }: Props) {
  return (
    <Switch.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={(event) => onChange(event.checked)}
      display="flex"
      alignItems="flex-start"
      justifyContent="space-between"
      gap={4}
      w="full"
    >
      {/* Announced as a switch (an on/off setting), not a plain checkbox. */}
      <Switch.HiddenInput role="switch" />
      <div className="flex flex-col gap-1">
        <Switch.Label fontSize="sm" fontWeight="medium">
          {label}
        </Switch.Label>
        {hint && <p className="text-xs leading-relaxed text-fg-subtle">{hint}</p>}
      </div>
      <Switch.Control mt={0.5}>
        <Switch.Thumb />
      </Switch.Control>
    </Switch.Root>
  );
}
