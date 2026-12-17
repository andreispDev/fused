import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createLetter, deleteLetter, listLetters, updateLetter } from "../api";
import { documentKeys } from "../queryKeys";

/** Every letter, and ways to start, save and delete one. */
export function useLetters() {
  const queryClient = useQueryClient();
  const letters = useQuery({ queryKey: documentKeys.letters, queryFn: listLetters });
  const refresh = () => queryClient.invalidateQueries({ queryKey: documentKeys.letters });
  const create = useMutation({ mutationFn: createLetter, onSuccess: refresh });
  const save = useMutation({
    mutationFn: ({ id, ...changes }: { id: string; title?: string; html?: string }) =>
      updateLetter(id, changes),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteLetter, onSuccess: refresh });
  return {
    letters: letters.data ?? [],
    isLoading: letters.isPending,
    create: create.mutateAsync,
    save: save.mutate,
    remove: remove.mutate,
    error: letters.error?.message ?? save.error?.message ?? null,
  };
}
