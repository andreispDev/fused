import type { LucideIcon } from "lucide-react";

type Props = { icon: LucideIcon; label: string; onClick: () => void; pressed?: boolean };

/** A small text button under an answer (Copy, Explain simpler, Listen). */
export function ActionButton({ icon: Icon, label, onClick, pressed }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-fg-subtle transition-[background-color,color,scale] hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95 aria-pressed:text-fg"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}
