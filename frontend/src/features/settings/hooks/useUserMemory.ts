import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { forgetAllFacts, forgetFact, getMemory } from "../api";
import { settingsKeys } from "../queryKeys";

/** The facts remembered across chats, and ways to forget them. */
export function useUserMemory() {
  const queryClient = useQueryClient();
  const memory = useQuery({ queryKey: settingsKeys.memory, queryFn: getMemory });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: settingsKeys.memory });
  const forgetOne = useMutation({ mutationFn: forgetFact, onSuccess: refresh });
  const forgetAll = useMutation({ mutationFn: forgetAllFacts, onSuccess: refresh });

  return {
    facts: memory.data?.facts ?? [],
    forget: forgetOne.mutate,
    forgetAll: () => forgetAll.mutate(),
    isBusy: forgetOne.isPending || forgetAll.isPending,
    error: memory.error?.message ?? forgetOne.error?.message ?? forgetAll.error?.message ?? null,
  };
}
