import { useQuery } from "@tanstack/react-query";
import { fetchSystemStatus, fetchUsage } from "../api";

const SYSTEM_REFRESH_MS = 3000; // live enough to see a model working, light on the CPU

/** Usage numbers, fetched fresh each time the dashboard opens. */
export function useUsageStats(isOpen: boolean) {
  return useQuery({
    queryKey: ["dashboard", "usage"],
    queryFn: fetchUsage,
    enabled: isOpen,
    refetchOnMount: "always",
  });
}

/** CPU, memory, disk and Ollama models, refreshed every few seconds while the dashboard is open. */
export function useSystemStatus(isOpen: boolean) {
  return useQuery({
    queryKey: ["dashboard", "system"],
    queryFn: fetchSystemStatus,
    enabled: isOpen,
    refetchInterval: isOpen ? SYSTEM_REFRESH_MS : false,
  });
}
