import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changePin,
  disableLock,
  enableLock,
  getLockStatus,
  lockNow,
  resetLock,
  unlock,
} from "../api";
import { lockKeys } from "../queryKeys";

const STATUS_REFRESH_MS = 60_000; // notices the backend's idle auto-lock within a minute

/** Is the lock on, and is the app locked? */
export function useLockStatus() {
  return useQuery({
    queryKey: lockKeys.status,
    queryFn: getLockStatus,
    refetchInterval: STATUS_REFRESH_MS,
  });
}

/** Every lock action; each one refreshes the status, and unlocking reloads all data. */
export function useLockActions() {
  const queryClient = useQueryClient();
  const refreshStatus = () => queryClient.invalidateQueries({ queryKey: lockKeys.status });
  const refreshAll = () => queryClient.invalidateQueries();
  return {
    unlock: useMutation({ mutationFn: unlock, onSuccess: refreshAll }),
    lockNow: useMutation({ mutationFn: lockNow, onSuccess: refreshStatus }),
    enable: useMutation({ mutationFn: enableLock, onSuccess: refreshStatus }),
    change: useMutation({
      mutationFn: ({ oldPin, newPin }: { oldPin: string; newPin: string }) =>
        changePin(oldPin, newPin),
    }),
    disable: useMutation({ mutationFn: disableLock, onSuccess: refreshStatus }),
    reset: useMutation({ mutationFn: resetLock, onSuccess: refreshAll }),
  };
}
