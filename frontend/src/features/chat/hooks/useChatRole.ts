import {
  useActiveConversation,
  useConversationDetail,
  useCreateConversation,
  useUpdateConversation,
} from "../../conversations";
import { roleOf, useRoleList } from "../../roles";
import { useChatChoices } from "../chatChoicesStore";

/** The open chat's role, and a way to change it (a new chat is saved first). */
export function useChatRole() {
  const { activeId, setActiveId } = useActiveConversation();
  const roles = useRoleList().data ?? [];
  const detail = useConversationDetail(activeId).data;
  const update = useUpdateConversation();
  const { mutateAsync: create } = useCreateConversation();
  const { adopt } = useChatChoices();

  const choose = async (roleId: string) => {
    let id = activeId;
    if (id === null) {
      id = (await create(null)).id;
      adopt(id);
      setActiveId(id);
    }
    update(id, { role_id: roleId });
  };
  const role = roleOf(roles, detail?.role_id);
  // A copy with no format of its own answers like the built-in role it was copied from.
  const format = role?.answer_format ?? roles.find((r) => r.id === role?.base)?.answer_format;
  return { roles, role, format: format ?? null, choose };
}
