import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../api";

const HEALTH_POLL_MS = 10_000;

export type OllamaStatus = "checking" | "online" | "ollama-offline" | "backend-offline";

/** Polls /api/health and says whether the backend and Ollama are up. */
export function useOllamaStatus(): OllamaStatus {
  const query = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth,
    refetchInterval: HEALTH_POLL_MS,
    retry: false,
  });
  if (query.isPending) return "checking";
  if (query.isError) return "backend-offline";
  return query.data.ollama ? "online" : "ollama-offline";
}
