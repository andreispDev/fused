import type { ReactNode } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { COLOR, type Theme } from "../brand";
import { glide, rise } from "../motion";
import { RisingText } from "./RisingText";

type Props = { headline: string; detail?: string; from: number; to: number; theme?: Theme; /** Where the veil ends, as a part of the frame width. */ edge?: number; children?: ReactNode };

const FADE = { light: "241,241,241", dark: "11,11,11" };

/** The left column of a feature shot: the stage fades over the window, and the words sit on it. */
export function Headline({ headline, detail, from, to, theme = "light", edge = 0.42, children }: Props) {
  const frame = useCurrentFrame();
  if (frame < from || frame > to + 5) return null;
  const veil = rise(frame, from, 11) * (1 - glide(frame, to - 6, 11));
  const wordsOut = to - 10;
  const rgb = FADE[theme];
  const sub = rise(frame, from + 9, 14) * (1 - rise(frame, wordsOut, 8));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: veil, background: `linear-gradient(90deg, rgb(${rgb}) ${edge * 100 - 5}%, rgba(${rgb},0.9) ${edge * 100 - 3}%, rgba(${rgb},0) ${edge * 100 + 1.5}%)` }} />
      <div style={{ position: "absolute", left: 110, top: 0, bottom: 0, width: 560, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
        <RisingText
          text={headline}
          at={from + 3}
          step={1.5}
          dur={16}
          out={wordsOut}
          style={{ fontSize: 88, lineHeight: 1.04, fontWeight: 650, letterSpacing: "-0.04em", color: theme === "light" ? COLOR.ink : COLOR.onDark }}
        />
        {detail && (
          <div style={{ fontSize: 34, lineHeight: 1.35, fontWeight: 450, letterSpacing: "-0.015em", color: theme === "light" ? COLOR.muted : COLOR.mutedOnDark, opacity: sub, translate: `0 ${(1 - sub) * 14}px` }}>
            {detail}
          </div>
        )}
        {children}
      </div>
    </AbsoluteFill>
  );
}
