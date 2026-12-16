import type { ReactNode } from "react";
import { cn } from "../lib/cn";

type Tone = "info" | "warning" | "error";
type Props = { tone: Tone; children: ReactNode; className?: string };

const TONE_CLASSES: Record<Tone, string> = {
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  error: "bg-danger-soft text-danger",
};

/** A message strip (Ollama status, chat errors). */
export function Banner({ tone, children, className }: Props) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "animate-enter px-4 py-2.5 text-sm [&_code]:font-mono",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
