import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import data from "../clips/lesson.json";
import { ClipShot } from "../components/ClipShot";
import { Label } from "../components/Label";
import { Logo } from "../components/Logo";
import { Words } from "../components/Words";
import type { Segment } from "../lib/clip";
import { ease, theme } from "../theme";

// Real recording: typing 1.9–4.1 s, Enter at 4.1 s, the lesson writes itself until 44.5 s,
// the reader scrolls down from 53 s, and opens the quiz answer at 74.4 s.
const SEGMENTS: Segment[] = [
  { dur: 2.7, src: 1.5, rate: 1 }, // typing and Send, real speed
  { dur: 2.3, src: 4.2, rate: 1.9 }, // the answer starts landing
  { dur: 11.5, src: 8.6, rate: 3.1 }, // the rest of the lesson writes itself (sped up)
  { dur: 2.8, src: 58, rate: 1.4 }, // the cooking scenario and the takeaways
  { dur: 4.2, src: 71.6, rate: 1 }, // the quiz: Show answer
];
export const LESSON_SECONDS = SEGMENTS.reduce((s, x) => s + x.dur, 0);

/** Hook, name and the first lesson: one continuous take of the real app. */
export function Lesson() {
  return (
    <AbsoluteFill>
      <ClipShot
        clip="lesson"
        data={data}
        segments={SEGMENTS}
        camera={[
          { t: 0, x: 720, y: 330, z: 0.74 },
          { t: 4.9, x: 620, y: 300, z: 1.42, dur: 0.6 },
          { t: 8.4, x: 620, y: 560, z: 1.42, dur: 1.4 },
          { t: 16.2, x: 620, y: 440, z: 1.3, dur: 0.5 },
          { t: 19.4, x: 620, y: 500, z: 1.42, dur: 0.6 },
        ]}
      />
      <Intro />
      <Label text="A quick answer first" at={5.3} out={7.6} x={56} y={150} />
      <Label text="Then the steps, in order" at={7.9} out={11.6} x={56} y={150} />
      <Label text="A real-life example, in your theme: cooking" at={12} out={16.2} x={56} y={150} />
      <Label text="Key takeaways, then a small quiz" at={16.5} out={22.8} x={56} y={150} />
    </AbsoluteFill>
  );
}

/** Above the small window: the question that starts the film, then the name. */
function Intro() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const name = interpolate(t, [2.75, 3.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.arrive });
  const gone = interpolate(t, [4.75, 4.95], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.leave });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 72 }}>
      <Words text="Stuck on photosynthesis?" at={0.25} out={2.45} size={82} strong="photosynthesis?" />
      <div
        style={{
          position: "absolute",
          top: 64,
          display: "flex",
          alignItems: "center",
          gap: 26,
          opacity: name * (1 - gone),
          filter: `blur(${(1 - name) * 8 + gone * 8}px)`,
        }}
      >
        <Logo size={92} />
        <div style={{ fontFamily: theme.font }}>
          <div style={{ fontSize: 64, fontWeight: 650, letterSpacing: "-0.035em", color: theme.ink, lineHeight: 1 }}>Train of Thoughts</div>
          <div style={{ fontSize: 30, fontWeight: 480, color: theme.inkSoft, marginTop: 10 }}>A patient tutor that runs on your computer</div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
