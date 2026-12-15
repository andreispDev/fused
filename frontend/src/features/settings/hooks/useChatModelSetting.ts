import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, listModels, updateSettings } from "../api";

const settingsKey = ["settings"] as const;
const modelsKey = ["models"] as const;

/** Embedding models (nomic-embed-text, mxbai-embed-large, ...) can't chat, so hide them here. */
function canChat(modelName: string): boolean {
  return !modelName.includes("embed");
}

/** The chosen chat model, the installed models, and a way to change the choice. */
export function useChatModelSetting() {
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: settingsKey, queryFn: getSettings });
  const models = useQuery({ queryKey: modelsKey, queryFn: listModels, retry: false });
  const update = useMutation({
    mutationFn: (chatModel: string) => updateSettings({ model: { chat_model: chatModel } }),
    onSuccess: (saved) => queryClient.setQueryData(settingsKey, saved),
  });

  const chatModel = settings.data?.model.chat_model ?? "";
  const installed = (models.data?.models ?? []).filter(canChat);

  return {
    chatModel,
    installed,
    isLoading: settings.isPending || models.isPending,
    isInstalled: installed.includes(chatModel),
    loadError: (settings.error ?? models.error)?.message ?? null,
    saveError: update.error?.message ?? null,
    setChatModel: update.mutate,
  };
}
