type Props = { hint: string; isSaving: boolean; queued: number | null; error: string | null };

/** The note under a setting that re-indexes files: what it does, then what happened. */
export function ReindexStatus({ hint, isSaving, queued, error }: Props) {
  if (error) return <p className="text-sm text-danger">{error}</p>;
  let text = hint;
  if (isSaving) text = "Saving and re-indexing…";
  else if (queued !== null) text = `Re-indexing ${queued} ${queued === 1 ? "file" : "files"}.`;
  return (
    <p role="status" className="text-xs leading-relaxed text-fg-subtle">
      {text}
    </p>
  );
}
