import { deleteResource, getJson, sendJson } from "../../shared/lib/http";
import type { Role, RoleInput } from "../../shared/types/api";

const rolePath = (id: string) => `/roles/${encodeURIComponent(id)}`;

/** GET /api/roles: the built-in roles first, then the user's own. */
export function listRoles(): Promise<Role[]> {
  return getJson<Role[]>("/roles");
}

/** POST /api/roles */
export function createRole(role: RoleInput): Promise<Role> {
  return sendJson<Role>("POST", "/roles", role);
}

/** PATCH /api/roles/{id} (the user's own roles only). */
export function updateRole(id: string, role: RoleInput): Promise<Role> {
  return sendJson<Role>("PATCH", rolePath(id), role);
}

/** DELETE /api/roles/{id}: its chats go back to the role it was copied from. */
export function deleteRole(id: string): Promise<void> {
  return deleteResource(rolePath(id));
}
