/** Plain text where `backticks` become inline code, e.g. "Run `ollama pull qwen3:4b`". */
export function CodeText({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="rounded-md bg-muted px-1 font-mono">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}
