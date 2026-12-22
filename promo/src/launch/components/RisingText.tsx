import { useCurrentFrame } from "remotion";
import type { CSSProperties } from "react";
import { rise } from "../motion";

type Props = {
  text: string;
  at: number;
  /** Frame when the line leaves; leave out to keep it. */
  out?: number;
  /** Frames between parts. */
  step?: number;
  /** Frames each part takes to rise. */
  dur?: number;
  by?: "word" | "letter";
  style?: CSSProperties;
};

/** Text that rises out of a mask, part by part, and leaves upwards. */
export function RisingText({ text, at, out, step = 2, dur = 22, by = "word", style }: Props) {
  const frame = useCurrentFrame();
  const parts = by === "word" ? text.split(" ") : [...text];
  const leave = out === undefined ? 0 : rise(frame, out, 8);
  return (
    <div style={{ opacity: 1 - leave, translate: `0 ${-24 * leave}px`, ...style }}>
      {parts.map((part, i) => {
        const p = rise(frame, at + i * step, dur);
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0.08em 0.05em 0.2em", margin: "-0.08em -0.05em -0.2em" }}>
            <span style={{ display: "inline-block", translate: `0 ${(1 - p) * 115}%`, whiteSpace: "pre" }}>
              {part}
              {by === "word" && i < parts.length - 1 ? " " : ""}
            </span>
          </span>
        );
      })}
    </div>
  );
}
