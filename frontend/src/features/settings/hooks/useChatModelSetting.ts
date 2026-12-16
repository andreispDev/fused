import { useQuery } from "@tanstack/react-query";
import { listModels } from "../api";
import { settingsKeys } from "../queryKeys";
import { useSettings } from "./useSettings";

/** Embedding models (nomic-embed-text, mxbai-embed-large, ...) can't chat; they only embed. */
export function isEmbeddingModel(modelName: string): boolean {
  return modelName.includes("embed");
}

/** Claude models run at Anthropic, over the internet (backend: is_cloud_model). */
export function isCloudModel(modelName: string): boolean {
  return modelName.startsWith("claude-");
}

/** Pickable models: chat (local + Claude), local-only chat, and embedding models. */
export function useInstalledModels() {
  const models = useQuery({ queryKey: settingsKeys.models, queryFn: listModels, retry: false });
  const all = models.data?.models ?? [];
  const chat = all.filter((name) => !isEmbeddingModel(name));
  return {
    chat,
    local: chat.filter((name) => !isCloudModel(name)),
    embedding: all.filter(isEmbeddingModel),
    cloudError: models.data?.cloud_error ?? null,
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
    isCloud: isCloudModel(chatModel),
    cloudError: models.cloudError,
    loadError: loadError ?? models.error,
    saveError,
    setChatModel: (chat_model: string) => saveModel({ chat_model }),
  };
}
