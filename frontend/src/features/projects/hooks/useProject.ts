import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FileInfo, ProjectSettings } from "../../../shared/types/api";
import {
  addFact,
  changeFact,
  forgetFact,
  listFacts,
  listProjectFiles,
  removeProjectFile,
  saveProject,
  uploadProjectFile,
} from "../api";

const POLL_MS = 1500;
const keys = {
  facts: (id: string) => ["projects", id, "facts"] as const,
  files: (id: string) => ["projects", id, "files"] as const,
};
const isReading = (file: FileInfo) => file.status !== "ready" && file.status !== "error";

/** Save a project's instructions and default role; `onSaved` refreshes the folder list. */
export function useSaveProject(folderId: string, onSaved: () => void) {
  const save = useMutation({
    mutationFn: (settings: ProjectSettings) => saveProject(folderId, settings),
    onSuccess: onSaved,
  });
  return { save: save.mutate, error: save.error?.message ?? null };
}

/** What a project remembers, and ways to add, edit, pin and forget facts. */
export function useProjectMemory(folderId: string) {
  const queryClient = useQueryClient();
  const facts = useQuery({ queryKey: keys.facts(folderId), queryFn: () => listFacts(folderId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.facts(folderId) });
  const add = useMutation({
    mutationFn: (text: string) => addFact(folderId, text),
    onSuccess: refresh,
  });
  const change = useMutation({
    mutationFn: ({ id, ...rest }: { id: string; text?: string; pinned?: boolean }) =>
      changeFact(folderId, id, rest),
    onSuccess: refresh,
  });
  const forget = useMutation({
    mutationFn: (id: string) => forgetFact(folderId, id),
    onSuccess: refresh,
  });
  return {
    facts: facts.data ?? [],
    add: add.mutateAsync,
    edit: (id: string, text: string) => change.mutate({ id, text }),
    pin: (id: string, pinned: boolean) => change.mutate({ id, pinned }),
    forget: forget.mutate,
    error: facts.error?.message ?? add.error?.message ?? change.error?.message ?? null,
  };
}

/** A project's shared files (polled while any is still being read), add and remove. */
export function useProjectFiles(folderId: string) {
  const queryClient = useQueryClient();
  const files = useQuery({
    queryKey: keys.files(folderId),
    queryFn: () => listProjectFiles(folderId),
    refetchInterval: (query) => (query.state.data?.some(isReading) ? POLL_MS : false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.files(folderId) });
  const upload = useMutation({
    mutationFn: async (picked: File[]) => {
      for (const file of picked) await uploadProjectFile(folderId, file);
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (fileId: string) => removeProjectFile(folderId, fileId),
    onSuccess: refresh,
  });
  return {
    files: files.data ?? [],
    upload: upload.mutate,
    isUploading: upload.isPending,
    remove: remove.mutate,
    error: upload.error?.message ?? remove.error?.message ?? files.error?.message ?? null,
  };
}
