import { Select } from "../../../../shared/components/Select";
import { TextArea } from "../../../../shared/components/TextArea";
import { TextField } from "../../../../shared/components/TextField";
import type { Role, RoleBase, RoleInput } from "../../../../shared/types/api";
import { MAX_INSTRUCTIONS_LENGTH, MAX_ROLE_NAME_LENGTH, ROLE_DESCRIPTIONS } from "../../../roles";
import { FORMAT_OPTIONS } from "../../options";

const BASES: { value: RoleBase; label: string }[] = [
  { value: "tutor", label: "Tutor" },
  { value: "reader", label: "Reader" },
  { value: "writer", label: "Writer" },
  { value: "reviewer", label: "Reviewer" },
];
const LIKE_BASE = "";

type Props = { role: Role; onSave: (role: RoleInput) => void };

/** The fields of one of the user's own roles; each saves when the user leaves it. */
export function RoleEditor({ role, onSave }: Props) {
  const current: RoleInput = {
    name: role.name,
    base: role.base,
    instructions: role.instructions,
    answer_format: role.answer_format,
  };
  const save = (changes: Partial<RoleInput>) => onSave({ ...current, ...changes });
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
      <TextField
        key={`name-${role.name}`}
        label="Name"
        value={role.name}
        maxLength={MAX_ROLE_NAME_LENGTH}
        onCommit={(name) => name.trim() && save({ name })}
      />
      <Select
        label="Works like"
        value={role.base}
        options={BASES}
        hint={ROLE_DESCRIPTIONS[role.base]}
        onChange={(base) => save({ base: base as RoleBase })}
      />
      <Select
        label="Answer format"
        value={role.answer_format ?? LIKE_BASE}
        options={[{ value: LIKE_BASE, label: "Same as the role it works like" }, ...FORMAT_OPTIONS]}
        onChange={(format) =>
          save({ answer_format: (format || null) as RoleInput["answer_format"] })
        }
      />
      <TextArea
        key={`instructions-${role.instructions}`}
        label="Instructions"
        value={role.instructions}
        maxLength={MAX_INSTRUCTIONS_LENGTH}
        placeholder="For example: Use formal English. Keep answers under 200 words."
        hint="How this role should answer. In Document mode it changes only the tone, never the facts."
        onCommit={(instructions) => save({ instructions })}
      />
    </div>
  );
}
