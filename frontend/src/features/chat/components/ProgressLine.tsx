import type { Progress } from "../../../shared/types/api";

type Props = { progress: Progress };

/** "Summarizing section 3/8…" with a thin bar that fills as sections finish. */
export function ProgressLine({ progress }: Props) {
  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <div className="flex max-w-sm animate-fade flex-col gap-2 py-1">
      <p role="status" className="text-sm text-fg-muted tabular-nums">
        {progress.message}
      </p>
      <div
        role="progressbar"
        aria-label="Summary progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full origin-left rounded-full bg-fg-muted transition-[scale] duration-(--duration-slow)"
          style={{ scale: `${percent / 100} 1` }}
        />
      </div>
    </div>
  );
}
