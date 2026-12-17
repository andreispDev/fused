import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role, RoleInput } from "../../../shared/types/api";
import { createRole, deleteRole, listRoles, updateRole } from "../api";

export const roleKeys = { list: ["roles"] as const };

/** Every role, built-in first. */
export function useRoleList() {
  return useQuery({ queryKey: roleKeys.list, queryFn: listRoles });
}

/** The role with this id, or Tutor when the chat has none (or its role was deleted). */
export function roleOf(roles: Role[], id: string | null | undefined): Role | undefined {
  return roles.find((role) => role.id === id) ?? roles.find((role) => role.id === "tutor");
}

/** Copy, change and delete the user's own roles; refreshes the list (and chats, on delete). */
export function useRoleActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: roleKeys.list });
  const create = useMutation({ mutationFn: createRole, onSuccess: refresh });
  const update = useMutation({
    mutationFn: ({ id, role }: { id: string; role: RoleInput }) => updateRole(id, role),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: deleteRole,
    onSuccess: async () => {
      await refresh();
      // Chats that used it now show the role it was copied from (conversationKeys.all).
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  return {
    create: create.mutateAsync,
    update: (id: string, role: RoleInput) => update.mutate({ id, role }),
    remove: remove.mutate,
    error: create.error?.message ?? update.error?.message ?? remove.error?.message ?? null,
  };
}
