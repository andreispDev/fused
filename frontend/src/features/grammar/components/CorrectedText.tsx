/** Your whole message with every fix in, as you would send it. */
export function CorrectedText({ text }: { text: string }) {
  return (
    <section
      aria-label="Corrected message"
      className="mx-5 mb-3 animate-enter rounded-xl border border-success/30 bg-success-soft/40 p-3"
    >
      <p className="mb-1 text-xs font-medium text-success">Corrected</p>
      <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap">{text}</p>
    </section>
  );
}
