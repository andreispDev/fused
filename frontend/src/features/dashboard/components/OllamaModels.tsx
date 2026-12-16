import { CircleCheck, CircleOff } from "lucide-react";
import type { SystemStatus } from "../../../shared/types/api";
import { formatBytes, percentOf } from "../lib/format";

type Props = { ollama: SystemStatus["ollama"] };

/** Is Ollama running, which model is in memory, and what's installed. */
export function OllamaModels({ ollama }: Props) {
  if (!ollama.reachable) {
    return (
      <p className="flex items-center gap-2 text-sm text-danger">
        <CircleOff className="size-4" aria-hidden="true" />
        Ollama is not running. Start it to see your models.
      </p>
    );
  }
  const loaded = new Set(ollama.loaded.map((m) => m.name));
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="flex items-center gap-2 text-success">
        <CircleCheck className="size-4" aria-hidden="true" />
        Ollama is running
      </p>
      {ollama.loaded.length === 0 ? (
        <p className="text-fg-subtle">
          No model is loaded right now. It loads on the next question.
        </p>
      ) : (
        ollama.loaded.map((m) => (
          <p key={m.name} className="text-fg-muted">
            <span className="font-medium text-fg">{m.name}</span> is loaded:{" "}
            {formatBytes(m.size_bytes)}, {percentOf(m.vram_bytes, m.size_bytes)}% on the GPU.
          </p>
        ))
      )}
      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {ollama.installed.map((m) => (
          <li key={m.name} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="truncate">
              {m.name}
              {loaded.has(m.name) && <span className="ml-2 text-xs text-fg-subtle">(loaded)</span>}
            </span>
            <span className="shrink-0 text-xs text-fg-subtle tabular-nums">
              {formatBytes(m.size_bytes)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
