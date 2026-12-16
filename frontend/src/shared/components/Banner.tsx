import { CircleAlert, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

type Tone = "info" | "warning" | "error";
type Props = { tone: Tone; children: ReactNode; className?: string };

const TONES: Record<Tone, { icon: LucideIcon; className: string; iconClass: string }> = {
  info: { icon: Info, className: "bg-info-soft text-fg", iconClass: "text-fg-muted" },
  warning: { icon: TriangleAlert, className: "bg-warning-soft text-fg", iconClass: "text-warning" },
  error: { icon: CircleAlert, className: "bg-danger-soft text-fg", iconClass: "text-danger" },
};

/** A message strip across a pane (Ollama status, chat errors). */
export function Banner({ tone, children, className }: Props) {
  const { icon: Icon, className: toneClass, iconClass } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex animate-enter items-start gap-2.5 border-b border-border px-4 py-2.5 text-sm leading-relaxed [&_code]:font-mono",
        toneClass,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", iconClass)} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
