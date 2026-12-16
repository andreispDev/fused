import { useState } from "react";
import { Button } from "../../../../shared/components/Button";

type Props = {
  label: string;
  description: string;
  confirmText: string;
  onConfirm: () => void;
  isPending: boolean;
  done: string | null;
  error: string | null;
};

/** A destructive button that asks once more, in place, before it acts. */
export function ConfirmAction(props: Props) {
  const { label, description, confirmText, onConfirm, isPending, done, error } = props;
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs leading-relaxed text-fg-subtle">{description}</p>
        </div>
        {!isAsking && (
          <Button variant="secondary" size="sm" onClick={() => setIsAsking(true)}>
            {label}
          </Button>
        )}
      </div>
      {isAsking && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-danger">{confirmText}</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setIsAsking(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isPending}
              onClick={() => {
                onConfirm();
                setIsAsking(false);
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
      {(done || error) && (
        <p role="status" className={error ? "text-sm text-danger" : "text-sm text-fg-muted"}>
          {error ?? done}
        </p>
      )}
    </div>
  );
}
