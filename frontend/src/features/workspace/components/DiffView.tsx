import { cn } from "../../../shared/lib/cn";

const lineClass = (line: string) =>
  cn(
    "block px-3 whitespace-pre",
    line.startsWith("+") && "bg-success-soft",
    line.startsWith("-") && "bg-danger-soft",
    line.startsWith("@@") && "py-0.5 text-fg-subtle",
  );

/** A unified diff: removed lines on red, added lines on green. */
export function DiffView({ lines, label }: { lines: string[]; label: string }) {
  return (
    <pre
      aria-label={label}
      className="overflow-x-auto rounded-lg border border-border bg-bg py-1.5 font-mono text-xs leading-5"
    >
      {lines.map((line, index) => (
        // Diff lines repeat (blank lines), so their place is their key.
        <code key={index} className={lineClass(line)}>
          {line || " "}
        </code>
      ))}
    </pre>
  );
}
