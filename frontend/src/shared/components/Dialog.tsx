import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import { useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { IconButton } from "./IconButton";

type Props = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** "wide" for forms; "window" for a big two-column window (Settings). */
  size?: "default" | "wide" | "window";
};

const WIDTHS = { default: "max-w-md", wide: "max-w-xl", window: "max-w-4xl" } as const;

/** A modal window: scales in and out; closes with Esc, the × button or a click outside. */
export function Dialog({ title, isOpen, onClose, children, size = "default" }: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const isWindow = size === "window";
  return (
    <RadixDialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px]" />
        <RadixDialog.Content
          ref={contentRef}
          aria-describedby={undefined}
          // Focus a control named with data-initial-focus (e.g. Cancel), else the window itself,
          // so opening a dialog does not draw a focus ring on its first control.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const content = contentRef.current;
            (content?.querySelector<HTMLElement>("[data-initial-focus]") ?? content)?.focus();
          }}
          className={cn(
            "dialog-content fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border shadow-window outline-none",
            WIDTHS[size],
            isWindow ? "h-[min(42rem,calc(100dvh-2rem))] bg-surface" : "bg-elevated",
          )}
        >
          <header
            className={cn(
              "flex shrink-0 items-center justify-between gap-4 pr-3 pl-5",
              isWindow ? "h-12 border-b border-border" : "pt-4 pb-2",
            )}
          >
            <RadixDialog.Title className="text-[0.9375rem] font-semibold tracking-tight">
              {title}
            </RadixDialog.Title>
            <RadixDialog.Close asChild>
              <IconButton icon={X} label="Close" size="sm" />
            </RadixDialog.Close>
          </header>
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              isWindow ? "" : "overflow-y-auto px-5 pt-1 pb-5",
            )}
          >
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
