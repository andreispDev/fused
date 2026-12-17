import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actOnChange, listChangeSets, proposeChanges, type ChangeAction } from "../api";
import { workspaceKeys } from "./useLinkedFolder";

/** The project's change sets; ask for new ones; approve, reject or undo one file's change. */
export function useChanges(projectId: string) {
  const queryClient = useQueryClient();
  const sets = useQuery({
    queryKey: workspaceKeys.changes(projectId),
    queryFn: () => listChangeSets(projectId),
  });
  // A written or undone file is read again, so its status and the files list change too.
  const refresh = () => queryClient.invalidateQueries({ queryKey: workspaceKeys.all(projectId) });
  const propose = useMutation({
    mutationFn: ({ request, files }: { request: string; files: string[] }) =>
      proposeChanges(projectId, request, files),
    onSuccess: refresh,
  });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: ChangeAction }) => actOnChange(id, action),
    onSettled: refresh,
  });
  return {
    sets: sets.data ?? [],
    propose: propose.mutateAsync,
    isProposing: propose.isPending,
    proposeError: propose.error?.message ?? null,
    act: (id: string, action: ChangeAction) => act.mutate({ id, action }),
    actingOn: act.isPending ? act.variables.id : null,
    actError: act.error?.message ?? null,
  };
}
