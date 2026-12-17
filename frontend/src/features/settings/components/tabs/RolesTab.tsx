import { Copy, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "../../../../shared/components/ConfirmDialog";
import { IconButton } from "../../../../shared/components/IconButton";
import type { Role } from "../../../../shared/types/api";
import {
  MAX_ROLE_NAME_LENGTH,
  ROLE_DESCRIPTIONS,
  useRoleActions,
  useRoleList,
} from "../../../roles";
import { RoleEditor } from "./RoleEditor";

const copyName = (name: string) => `${name} (copy)`.slice(0, MAX_ROLE_NAME_LENGTH);

/** Roles: the built-in ones, and the user's own copies with their own instructions. */
export function RolesTab() {
  const roles = useRoleList().data ?? [];
  const actions = useRoleActions();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [doomed, setDoomed] = useState<Role | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  const copy = async (role: Role) => {
    const made = await actions.create({
      name: copyName(role.name),
      base: role.base,
      instructions: role.instructions,
      answer_format: role.built_in ? null : role.answer_format,
    });
    setEditingId(made.id);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-fg-muted">
        A role changes how a chat answers. Pick one for each chat next to the message box, or a
        default for a folder in its project settings. Copy a role to give it your own instructions.
      </p>
      <ul className="flex flex-col gap-1" aria-label="Roles">
        {roles.map((role) => (
          <li key={role.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-muted">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{role.name}</p>
                <p className="truncate text-xs text-fg-subtle">
                  {role.built_in
                    ? ROLE_DESCRIPTIONS[role.base]
                    : role.instructions || ROLE_DESCRIPTIONS[role.base]}
                </p>
              </div>
              <IconButton
                icon={Copy}
                size="sm"
                label={`Copy ${role.name}`}
                onClick={() => void copy(role)}
              />
              {!role.built_in && (
                <>
                  <IconButton
                    icon={Pencil}
                    size="sm"
                    label={`Edit ${role.name}`}
                    onClick={() => setEditingId(editingId === role.id ? null : role.id)}
                  />
                  <IconButton
                    icon={Trash2}
                    size="sm"
                    label={`Delete ${role.name}`}
                    onClick={() => {
                      setDoomed(role);
                      setIsAsking(true);
                    }}
                  />
                </>
              )}
            </div>
            {editingId === role.id && !role.built_in && (
              <RoleEditor role={role} onSave={(changes) => actions.update(role.id, changes)} />
            )}
          </li>
        ))}
      </ul>
      {actions.error && <p className="text-sm text-danger">{actions.error}</p>}
      <ConfirmDialog
        title="Delete role?"
        message={`"${doomed?.name ?? ""}" will be deleted. Chats using it go back to the role it was copied from.`}
        confirmLabel="Delete role"
        isOpen={isAsking}
        onConfirm={() => {
          if (doomed) actions.remove(doomed.id);
          setIsAsking(false);
        }}
        onCancel={() => setIsAsking(false)}
      />
    </div>
  );
}
