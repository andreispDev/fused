import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createNote, deleteNote, listNotes, updateNote } from "../api";
import { plannerKeys } from "../queryKeys";

/** A project's notes, and ways to start, save and delete them. */
export function useNotes(projectId: string) {
  const queryClient = useQueryClient();
  const key = plannerKeys.notes(projectId);
  const notes = useQuery({ queryKey: key, queryFn: () => listNotes(projectId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const create = useMutation({ mutationFn: () => createNote(projectId), onSuccess: refresh });
  const save = useMutation({
    mutationFn: ({ id, ...changes }: { id: string; title?: string; body?: string }) =>
      updateNote(id, changes),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteNote, onSuccess: refresh });
  return {
    notes: notes.data ?? [],
    isLoading: notes.isPending,
    create: create.mutateAsync,
    save: save.mutate,
    isSaving: save.isPending,
    remove: remove.mutate,
    error: notes.error?.message ?? save.error?.message ?? null,
  };
}
