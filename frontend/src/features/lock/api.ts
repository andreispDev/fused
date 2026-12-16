import { getJson, postNoContent } from "../../shared/lib/http";
import type { LockStatus } from "../../shared/types/api";

/** GET /api/lock */
export function getLockStatus(): Promise<LockStatus> {
  return getJson<LockStatus>("/lock");
}

/** POST /api/lock/enable */
export const enableLock = (pin: string) => postNoContent("/lock/enable", { pin });

/** POST /api/lock/unlock */
export const unlock = (pin: string) => postNoContent("/lock/unlock", { pin });

/** POST /api/lock/lock */
export const lockNow = () => postNoContent("/lock/lock", {});

/** POST /api/lock/change */
export const changePin = (oldPin: string, newPin: string) =>
  postNoContent("/lock/change", { old_pin: oldPin, new_pin: newPin });

/** POST /api/lock/disable */
export const disableLock = (pin: string) => postNoContent("/lock/disable", { pin });

/** POST /api/lock/reset: forgot the PIN; deletes every chat and turns the lock off. */
export const resetLock = () => postNoContent("/lock/reset", {});
