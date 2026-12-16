import { ArrowUpLeft, LoaderCircle, RefreshCw, WandSparkles } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import type { RewriteStyle } from "../../../shared/types/api";
import { useRewrites } from "../hooks/useRewrites";

const STYLE_LABELS: Record<RewriteStyle, { name: string; hint: string }> = {
  fluent: { name: "Fluent", hint: "Natural, like a native speaker" },
  standard: { name: "Standard", hint: "Your words, corrected" },
  professional: { name: "Professional", hint: "Polished, for work or school" },
};

type Props = { draft: string; onUse: (text: string) => void };

/** "Better ways to say it": fluent, standard and professional versions of the message. */
export function Rewrites({ draft, onUse }: Props) {
  const { ask, isAsked, isOutdated, isLoading, rewrites, isError } = useRewrites(draft);

  if (!isAsked || (isOutdated && !isLoading)) {
    return (
      <Button variant="secondary" size="sm" onClick={ask} className="self-start">
        {isAsked ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
        {!isAsked && <WandSparkles className="size-3.5" aria-hidden="true" />}
        {isAsked ? "Rewrite again" : "Better ways to say it"}
      </Button>
    );
  }
  if (isLoading) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-fg-muted">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        Writing better versions…
      </p>
    );
  }
  if (isError || rewrites.length === 0) {
    return <p className="text-sm text-fg-muted">No better versions this time. It reads well!</p>;
  }
  return (
    <ul aria-label="Better ways to say it" className="flex flex-col gap-2">
      {rewrites.map(({ style, text }) => (
        <li
          key={style}
          className="flex animate-enter flex-col gap-2 rounded-xl border border-border bg-elevated p-3 text-left shadow-xs"
        >
          <p className="text-xs text-fg-muted">
            <span className="font-medium text-fg">{STYLE_LABELS[style].name}</span> ·{" "}
            {STYLE_LABELS[style].hint}
          </p>
          <p className="text-[0.9375rem] leading-relaxed">{text}</p>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => onUse(text)}>
              <ArrowUpLeft className="size-3.5" aria-hidden="true" />
              Use this
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
