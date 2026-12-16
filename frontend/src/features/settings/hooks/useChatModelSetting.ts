import { useQuery } from "@tanstack/react-query";
import { listModels } from "../api";
import { settingsKeys } from "../queryKeys";
import { useSettings } from "./useSettings";

/** Embedding models (nomic-embed-text, mxbai-embed-large, ...) can't chat; they only embed. */
export function isEmbeddingModel(modelName: string): boolean {
  return modelName.includes("embed");
}

/** The models installed in Ollama, split into chat models and embedding models. */
export function useInstalledModels() {
  const models = useQuery({ queryKey: settingsKeys.models, queryFn: listModels, retry: false });
  const all = models.data?.models ?? [];
  return {
    chat: all.filter((name) => !isEmbeddingModel(name)),
    embedding: all.filter(isEmbeddingModel),
    isPending: models.isPending,
    error: models.error?.message ?? null,
  };
}

/** The chosen chat model, the installed models, and a way to change the choice. */
export function useChatModelSetting() {
  const { settings, loadError, saveError, saveGroup } = useSettings();
  const models = useInstalledModels();
  const saveModel = saveGroup("model");
  const chatModel = settings?.model.chat_model ?? "";

  return {
    chatModel,
    installed: models.chat,
    isLoading: settings === null || models.isPending,
    isInstalled: models.chat.includes(chatModel),
    loadError: loadError ?? models.error,
    saveError,
    setChatModel: (chat_model: string) => saveModel({ chat_model }),
  };
}
