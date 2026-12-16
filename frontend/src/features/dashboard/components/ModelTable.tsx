import type { ModelUsage } from "../../../shared/types/api";
import { formatCount } from "../lib/format";

type Props = { models: ModelUsage[] };

/** Calls, tokens and writing speed per model. */
export function ModelTable({ models }: Props) {
  if (models.length === 0) {
    return <p className="text-sm text-fg-subtle">No model calls yet. Ask something first.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-xs text-fg-subtle">
          <tr>
            <th scope="col" className="px-3 py-2 text-left font-medium">
              Model
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Calls
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Tokens in
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Tokens out
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Speed
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {models.map((m) => (
            <tr key={m.model} className="border-t border-border">
              <th scope="row" className="px-3 py-2 text-left font-normal">
                {m.model}
              </th>
              <td className="px-3 py-2 text-right">{formatCount(m.calls)}</td>
              <td className="px-3 py-2 text-right">{formatCount(m.prompt_tokens)}</td>
              <td className="px-3 py-2 text-right">{formatCount(m.output_tokens)}</td>
              <td className="px-3 py-2 text-right">
                {m.tokens_per_second === null ? "–" : `${m.tokens_per_second} tok/s`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
