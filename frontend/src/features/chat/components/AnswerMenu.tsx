import { Check, ChevronDown, Languages } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { LANGUAGE_OPTIONS, LENGTH_OPTIONS } from "../../settings";

const DEFAULT = "";

/** Short names for the button; the menu shows the full labels. */
const SHORT_LANGUAGE: Record<string, string> = {
  auto: "Auto",
  english: "English",
  filipino: "Tagalog",
  taglish: "Taglish",
  scenario_filipino: "Tagalog scenario",
};

type Option = { value: string; label: string };

type GroupProps = {
  title: string;
  value: string;
  defaultValue: string;
  options: Option[];
  onChange: (value: string) => void;
};

const labelOf = (options: Option[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

/** One titled list of choices; the first one follows Settings. */
function ChoiceGroup({ title, value, defaultValue, options, onChange }: GroupProps) {
  const items = [
    { value: DEFAULT, label: `${labelOf(options, defaultValue)} (default)` },
    ...options,
  ];
  return (
    <>
      <DropdownMenu.Label className="px-2 pt-1.5 pb-1 text-xs text-fg-subtle">
        {title}
      </DropdownMenu.Label>
      <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
        {items.map((item) => (
          <DropdownMenu.RadioItem
            key={item.value || "default"}
            value={item.value}
            className="flex h-8 cursor-default items-center gap-2 rounded-md px-2 text-chip text-fg outline-none select-none data-highlighted:bg-muted"
          >
            <span className="flex size-3.5 shrink-0 items-center justify-center">
              <DropdownMenu.ItemIndicator>
                <Check className="size-3.5" aria-hidden="true" />
              </DropdownMenu.ItemIndicator>
            </span>
            {item.label}
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </>
  );
}

type Props = {
  language: string | undefined;
  length: string | undefined;
  defaults: { language: string; length: string };
  onChange: (change: { language?: string; length?: string }) => void;
};

/** The answer's language and length for this chat, in one menu next to the message box. */
export function AnswerMenu({ language, length, defaults, onChange }: Props) {
  const shownLanguage = SHORT_LANGUAGE[language ?? defaults.language];
  const shownLength = labelOf(LENGTH_OPTIONS, length ?? defaults.length);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={`Answer language and length for this chat: ${shownLanguage}, ${shownLength}`}
        className="flex h-7 items-center gap-1.5 rounded-lg px-1.5 text-xs text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Languages className="size-3.5 shrink-0" aria-hidden="true" />
        {shownLanguage} · {shownLength}
        <ChevronDown className="size-3.5 shrink-0 text-fg" strokeWidth={2.5} aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          className="popover z-50 min-w-56 rounded-lg border border-border bg-elevated p-1 shadow-window"
        >
          <ChoiceGroup
            title="Language"
            value={language ?? DEFAULT}
            defaultValue={defaults.language}
            options={LANGUAGE_OPTIONS}
            onChange={(value) => onChange({ language: value || undefined })}
          />
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <ChoiceGroup
            title="Length"
            value={length ?? DEFAULT}
            defaultValue={defaults.length}
            options={LENGTH_OPTIONS}
            onChange={(value) => onChange({ length: value || undefined })}
          />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
