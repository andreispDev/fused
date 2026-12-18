import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FolderFile, LinkedFolder } from "../../../shared/types/api";
import { getLinkedFolder, linkFolder, listFolderFiles, syncFolder, unlinkFolder } from "../api";

const POLL_MS = 1500;
export const workspaceKeys = {
  all: (id: string) => ["workspace", id] as const,
  status: (id: string) => ["workspace", id, "status"] as const,
  files: (id: string) => ["workspace", id, "files"] as const,
  changes: (id: string) => ["workspace", id, "changes"] as const,
  scan: (id: string) => ["workspace", id, "scan"] as const,
  scanners: ["scanners"] as const,
};

/** Files still waiting or being read. */
export const readingCount = (folder: LinkedFolder) => folder.total - folder.ready - folder.failed;
const isReading = (file: FolderFile) => file.status !== "ready" && file.status !== "error";

/** The project's linked folder and its files (polled while any is read), link, sync, unlink. */
export function useLinkedFolder(projectId: string) {
  const queryClient = useQueryClient();
  const status = useQuery({
    queryKey: workspaceKeys.status(projectId),
    queryFn: () => getLinkedFolder(projectId),
    refetchInterval: (query) => {
      const folder = query.state.data;
      return folder && (readingCount(folder) > 0 || !folder.indexed_at) ? POLL_MS : false;
    },
  });
  const files = useQuery({
    queryKey: workspaceKeys.files(projectId),
    queryFn: () => listFolderFiles(projectId),
    enabled: Boolean(status.data),
    refetchInterval: (query) => (query.state.data?.some(isReading) ? POLL_MS : false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: workspaceKeys.all(projectId) });
  const link = useMutation({
    mutationFn: (path: string) => linkFolder(projectId, path),
    onSuccess: refresh,
  });
  const sync = useMutation({ mutationFn: () => syncFolder(projectId), onSuccess: refresh });
  const unlink = useMutation({ mutationFn: () => unlinkFolder(projectId), onSuccess: refresh });
  return {
    folder: status.data ?? null,
    isLoading: status.isLoading,
    files: files.data ?? [],
    link: link.mutate,
    isLinking: link.isPending,
    sync: sync.mutate,
    unlink: unlink.mutateAsync,
    isUnlinking: unlink.isPending,
    error:
      link.error?.message ??
      sync.error?.message ??
      unlink.error?.message ??
      status.error?.message ??
      null,
  };
}
