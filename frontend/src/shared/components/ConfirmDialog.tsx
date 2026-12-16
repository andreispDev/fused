import { Button } from "./Button";
import { Dialog } from "./Dialog";

type Props = {
  title: string;
  message: string;
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  isPending?: boolean;
};

/** A modal that asks before a destructive action. Cancel has focus, so Enter is safe. */
export function ConfirmDialog(props: Props) {
  const { title, message, isOpen, onConfirm, onCancel, confirmLabel = "Delete" } = props;
  return (
    <Dialog title={title} isOpen={isOpen} onClose={onCancel}>
      <p className="text-sm leading-relaxed text-fg-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        {/* Cancel first and focused: a stray Enter never deletes anything. */}
        <Button variant="ghost" onClick={onCancel} data-initial-focus>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={props.isPending}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
