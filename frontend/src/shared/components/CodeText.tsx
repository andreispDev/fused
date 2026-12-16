/** Plain text where `backticks` become inline code, e.g. "Run `ollama pull qwen3:4b`". */
export function CodeText({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="rounded bg-black/5 px-1 font-mono dark:bg-white/10">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}
