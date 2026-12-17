import { CircleAlert, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { IconButton } from "./IconButton";

type Tone = "info" | "warning" | "error";
type Props = {
  tone: Tone;
  children: ReactNode;
  className?: string;
  /** Shows a close button (for messages the user may want gone, like upload problems). */
  onDismiss?: () => void;
};

const TONES: Record<Tone, { icon: LucideIcon; className: string; iconClass: string }> = {
  info: { icon: Info, className: "bg-info-soft text-fg", iconClass: "text-fg-muted" },
  warning: { icon: TriangleAlert, className: "bg-warning-soft text-fg", iconClass: "text-warning" },
  error: { icon: CircleAlert, className: "bg-danger-soft text-fg", iconClass: "text-danger" },
};

/** A message strip across a pane (Ollama status, chat errors). */
export function Banner({ tone, children, className, onDismiss }: Props) {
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
      {onDismiss && (
        <IconButton
          icon={X}
          label="Dismiss"
          size="sm"
          className="-my-1 -mr-2"
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
