import { X } from "lucide-react";
import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";
import { closeDialogAnimated } from "../lib/closeDialog";
import { cn } from "../lib/cn";
import { IconButton } from "./IconButton";

type Props = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** "wide" for dialogs with tabs or forms (Settings). */
  size?: "default" | "wide";
};

/** A native modal <dialog>: fades in and out; closes with Esc, the × button or a click outside. */
export function Dialog({ title, isOpen, onClose, children, size = "default" }: Props) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog?.showModal) return; // jsdom has no <dialog> methods
    if (isOpen && !dialog.open) {
      dialog.showModal();
      // showModal focuses the first control (the ×); a dialog can name a safer one instead.
      dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    }
    if (!isOpen && dialog.open) void closeDialogAnimated(dialog);
  }, [isOpen]);

  // The dialog box has no padding (the inner div does), so a click on the dialog itself is a
  // click on the backdrop.
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault(); // close through React state, so the exit animation runs
        onClose();
      }}
      onClick={closeOnBackdrop}
      className={cn(
        "app-dialog m-auto w-[calc(100%-2rem)] rounded-2xl border border-border bg-elevated p-0 text-fg shadow-2xl",
        size === "wide" ? "max-w-2xl" : "max-w-md",
      )}
    >
      <div
        className={cn(
          "p-6",
          size === "wide" && "flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col pb-0",
        )}
      >
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <h1 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h1>
          <IconButton icon={X} label="Close" onClick={onClose} className="-mr-2" />
        </div>
        {children}
      </div>
    </dialog>
  );
}
