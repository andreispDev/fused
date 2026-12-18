import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Scan } from "../../../shared/types/api";
import {
  fixFinding,
  getLatestScan,
  getScanners,
  installScanners,
  startScan,
  stopExplaining,
  updateSecurityData,
} from "../api";
import { workspaceKeys } from "./useLinkedFolder";

const POLL_MS = 1500;
export const isScanBusy = (scan: Scan | null | undefined) =>
  scan?.status === "running" || scan?.status === "explaining";

/** Scanners, the latest report (polled while it runs or is explained), and its actions. */
export function useScans(projectId: string) {
  const queryClient = useQueryClient();
  const scanners = useQuery({ queryKey: workspaceKeys.scanners, queryFn: getScanners });
  const scan = useQuery({
    queryKey: workspaceKeys.scan(projectId),
    queryFn: () => getLatestScan(projectId),
    refetchInterval: (query) => (isScanBusy(query.state.data) ? POLL_MS : false),
  });
  const setScanners = {
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.scanners }),
  };
  const install = useMutation({ mutationFn: installScanners, ...setScanners });
  const update = useMutation({ mutationFn: () => updateSecurityData(projectId), ...setScanners });
  const refreshScan = () =>
    queryClient.invalidateQueries({ queryKey: workspaceKeys.scan(projectId) });
  const start = useMutation({ mutationFn: () => startScan(projectId), onSuccess: refreshScan });
  const stop = useMutation({ mutationFn: stopExplaining, onSuccess: refreshScan });
  const fix = useMutation({
    mutationFn: fixFinding,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.changes(projectId) }),
  });
  const error = [install, update, start, stop].find((m) => m.error)?.error?.message ?? null;
  return {
    scanners: scanners.data,
    scan: scan.data ?? null,
    install: () => install.mutate(),
    isInstalling: install.isPending,
    update: () => update.mutate(),
    isUpdating: update.isPending,
    start: () => start.mutate(),
    isStarting: start.isPending,
    stop: (scanId: string) => stop.mutate(scanId),
    error,
    fix: fix.mutateAsync,
    fixingId: fix.isPending ? fix.variables : null,
    fixError: fix.error ? { id: fix.variables ?? "", message: fix.error.message } : null,
  };
}
