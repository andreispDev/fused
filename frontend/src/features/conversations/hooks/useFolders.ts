import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Folder } from "../../../shared/types/api";
import { createFolder, deleteFolder, listFolders, renameFolder } from "../api";
import { conversationKeys } from "../queryKeys";

/** All sidebar folders, in the order they were made. */
export function useFolderList() {
  return useQuery({ queryKey: conversationKeys.folders, queryFn: listFolders });
}

/** Create, rename and (after a modal) delete folders; refreshes folders and chats. */
export function useFolderActions() {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: conversationKeys.folders });
    await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
  };
  const create = useMutation({ mutationFn: createFolder, onSuccess: refresh });
  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameFolder(id, name),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteFolder, onSuccess: refresh });
  // Kept while the modal fades out, so its text doesn't change mid-animation.
  const [target, setTarget] = useState<Folder | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  return {
    refresh: () => void refresh(),
    create: (name: string) => create.mutate(name),
    rename: (id: string, name: string) => rename.mutate({ id, name }),
    deletion: {
      target,
      isOpen: isAsking,
      ask: (folder: Folder) => {
        setTarget(folder);
        setIsAsking(true);
      },
      cancel: () => setIsAsking(false),
      confirm: () => {
        if (target) remove.mutate(target.id);
        setIsAsking(false);
      },
    },
  };
}
