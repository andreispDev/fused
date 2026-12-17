import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  conversationKeys,
  useActiveConversation,
  useCreateConversation,
} from "../../conversations";
import { uploadFile } from "../api";
import { UPLOAD_CONCURRENCY } from "../fileStatus";

/** Run `work` on every item, at most `limit` at a time. */
async function inBatches<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

function withoutOne(names: string[], name: string) {
  const index = names.indexOf(name);
  return index < 0 ? names : [...names.slice(0, index), ...names.slice(index + 1)];
}

function problemText(file: File, error: unknown) {
  const message = error instanceof Error ? error.message : "Couldn't upload this file.";
  return message.includes(file.name) ? message : `${file.name}: ${message}`;
}

/** Upload files into the open chat, a few at a time (creating a chat first if none is open). */
export function useFileUpload() {
  const queryClient = useQueryClient();
  const { activeId, setActiveId } = useActiveConversation();
  const { mutateAsync: createConversation } = useCreateConversation();
  const [uploading, setUploading] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);

  const uploadOne = async (conversationId: string, file: File) => {
    try {
      await uploadFile(conversationId, file);
    } catch (error) {
      setProblems((list) => [...list, problemText(file, error)]);
    } finally {
      setUploading((names) => withoutOne(names, file.name));
      await queryClient.invalidateQueries({ queryKey: conversationKeys.all });
    }
  };

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setProblems([]);
    setUploading((names) => [...names, ...files.map((file) => file.name)]);
    try {
      const conversationId = activeId ?? (await createConversation(null)).id;
      setActiveId(conversationId);
      await inBatches(files, UPLOAD_CONCURRENCY, (file) => uploadOne(conversationId, file));
    } catch (error) {
      setUploading([]); // the chat could not be created: nothing was sent
      setProblems([error instanceof Error ? error.message : "Couldn't upload the files."]);
    }
  };

  return {
    upload: (files: File[]) => void upload(files),
    uploadingNames: uploading,
    problems,
    addProblem: (text: string) => setProblems((list) => [...list, text]),
    clearProblems: () => setProblems([]),
  };
}
