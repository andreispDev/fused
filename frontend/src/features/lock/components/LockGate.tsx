import type { ReactNode } from "react";
import { useLockStatus } from "../hooks/useLock";
import { LockScreen } from "./LockScreen";

/** Renders the app only when it isn't locked; otherwise the PIN screen. */
export function LockGate({ children }: { children: ReactNode }) {
  const { data, isPending } = useLockStatus();
  if (isPending) return null; // a moment at start-up; avoids flashing the chats
  if (data?.locked) return <LockScreen />;
  return children; // also when the backend is down: the app shows its own banner
}
