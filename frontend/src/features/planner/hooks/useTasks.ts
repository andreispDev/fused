import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TaskInput } from "../../../shared/types/api";
import { createTask, deleteTask, listTasks, updateTask } from "../api";
import { plannerKeys } from "../queryKeys";

/** A project's tasks, and ways to add, change and delete them (Today refreshes too). */
export function useTasks(projectId: string) {
  const queryClient = useQueryClient();
  const key = plannerKeys.tasks(projectId);
  const tasks = useQuery({ queryKey: key, queryFn: () => listTasks(projectId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: plannerKeys.all });
  const create = useMutation({
    mutationFn: (task: TaskInput) => createTask(projectId, task),
    onSuccess: refresh,
  });
  const update = useTaskUpdate();
  const remove = useMutation({ mutationFn: deleteTask, onSuccess: refresh });
  return {
    tasks: tasks.data ?? [],
    create: create.mutateAsync,
    update,
    remove: remove.mutate,
    error: tasks.error?.message ?? create.error?.message ?? null,
  };
}

/** Change one task (from a project or from Today); refreshes every planner list. */
export function useTaskUpdate() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Partial<TaskInput> }) =>
      updateTask(id, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: plannerKeys.all }),
  });
  return (id: string, changes: Partial<TaskInput>) => mutation.mutate({ id, changes });
}
