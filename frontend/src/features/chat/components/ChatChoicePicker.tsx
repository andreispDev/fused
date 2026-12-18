import { GraduationCap, LayoutList, Shapes, UserRound, type LucideIcon } from "lucide-react";
import { useId } from "react";
import { FORMAT_OPTIONS, LEVEL_OPTIONS, THEME_OPTIONS, useSettings } from "../../settings";
import { useChatChoice } from "../hooks/useChatChoice";
import { useChatRole } from "../hooks/useChatRole";
import type { ChatChoice } from "../chatChoicesStore";
import { AnswerMenu } from "./AnswerMenu";

const DEFAULT = "";

type PickerProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  defaultLabel?: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

/** One small dropdown: "Default (Simple)" or a choice for this chat only. */
function Picker({ icon: Icon, label, value, defaultLabel, options, onChange }: PickerProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-1.5 rounded-lg px-1.5 text-fg-muted hover:bg-muted">
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-7 cursor-pointer bg-transparent text-xs focus-visible:outline-2 focus-visible:outline-ring"
      >
        {defaultLabel !== undefined && <option value={DEFAULT}>{defaultLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

/** Role, format, level, theme, language and length for this chat only, next to the message box. */
export function ChatChoicePicker() {
  const learning = useSettings().settings?.learning;
  const { choice, choose } = useChatChoice();
  const chatRole = useChatRole();
  if (!learning) return null;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {chatRole.role && (
        <Picker
          icon={UserRound}
          label="Role of this chat"
          value={chatRole.role.id}
          options={chatRole.roles.map((role) => ({ value: role.id, label: role.name }))}
          onChange={(roleId) => void chatRole.choose(roleId)}
        />
      )}
      <Picker
        icon={LayoutList}
        label="Answer format for this chat"
        value={choice.format ?? DEFAULT}
        defaultLabel={`${labelOf(FORMAT_OPTIONS, chatRole.format ?? learning.answer_format)} (default)`}
        options={FORMAT_OPTIONS}
        onChange={(format) =>
          choose({ ...choice, format: (format || undefined) as typeof choice.format })
        }
      />
      <Picker
        icon={GraduationCap}
        label="Explanation level for this chat"
        value={choice.level ?? DEFAULT}
        defaultLabel={`${labelOf(LEVEL_OPTIONS, learning.level)} (default)`}
        options={LEVEL_OPTIONS}
        onChange={(level) =>
          choose({ ...choice, level: (level || undefined) as typeof choice.level })
        }
      />
      <Picker
        icon={Shapes}
        label="Scenario theme for this chat"
        value={choice.theme ?? DEFAULT}
        defaultLabel={`${labelOf(THEME_OPTIONS, learning.theme)} (default)`}
        options={THEME_OPTIONS}
        onChange={(theme) =>
          choose({ ...choice, theme: (theme || undefined) as typeof choice.theme })
        }
      />
      <AnswerMenu
        language={choice.language}
        length={choice.length}
        defaults={{ language: learning.answer_language, length: learning.length }}
        onChange={(change) => choose({ ...choice, ...(change as Partial<ChatChoice>) })}
      />
    </div>
  );
}
