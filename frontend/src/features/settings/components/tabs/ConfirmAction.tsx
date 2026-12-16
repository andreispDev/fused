import { useState } from "react";
import { Button } from "../../../../shared/components/Button";
import { ConfirmDialog } from "../../../../shared/components/ConfirmDialog";

type Props = {
  label: string;
  description: string;
  confirmText: string;
  onConfirm: () => void;
  isPending: boolean;
  done: string | null;
  error: string | null;
};

/** A destructive button that asks in a modal before it acts. */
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
        <Button variant="secondary" size="sm" onClick={() => setIsAsking(true)}>
          {label}
        </Button>
      </div>
      <ConfirmDialog
        title={`${label}?`}
        message={confirmText}
        isOpen={isAsking}
        isPending={isPending}
        onCancel={() => setIsAsking(false)}
        onConfirm={() => {
          onConfirm();
          setIsAsking(false);
        }}
      />
      {(done || error) && (
        <p role="status" className={error ? "text-sm text-danger" : "text-sm text-fg-muted"}>
          {error ?? done}
        </p>
      )}
    </div>
  );
}
