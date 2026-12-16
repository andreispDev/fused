import { SegmentGroup } from "@chakra-ui/react";
import { useId, type ReactNode } from "react";

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };
type Props<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
};

/** A row of mutually exclusive choices (Saas UI segment group, its thumb slides). */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-medium">
        {label}
      </span>
      <SegmentGroup.Root
        aria-labelledby={labelId}
        value={value}
        onValueChange={(event) => event.value && onChange(event.value as T)}
        size="sm"
        w="full"
      >
        <SegmentGroup.Indicator />
        {options.map((option) => (
          <SegmentGroup.Item key={option.value} value={option.value} flex="1">
            <SegmentGroup.ItemText display="flex" alignItems="center" gap={1.5}>
              {option.icon}
              {option.label}
            </SegmentGroup.ItemText>
            <SegmentGroup.ItemHiddenInput />
          </SegmentGroup.Item>
        ))}
      </SegmentGroup.Root>
    </div>
  );
}
