import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Feature } from "./components/Feature";
import { Ground } from "./components/Ground";
import { blurSwap, carry } from "./lib/transitions";
import { EndCard, END_SECONDS } from "./scenes/EndCard";
import * as F from "./scenes/features";
import { sceneSeconds, type FeatureScene } from "./scenes/features";
import { Lesson, LESSON_SECONDS } from "./scenes/Lesson";

const TRANSITION = 0.5;
// Between scenes: a blur swap, or a carry when the story moves to a new place in the app.
const SCENES: { scene: FeatureScene; into: "blur" | "carry" }[] = [
  { scene: F.CLEARER, into: "blur" },
  { scene: F.EXPLAIN, into: "blur" },
  { scene: F.GRAMMAR, into: "carry" },
  { scene: F.DOCUMENT, into: "carry" },
  { scene: F.REFUSAL, into: "blur" },
  { scene: F.PICTURE, into: "carry" },
  { scene: F.SEARCH, into: "blur" },
  { scene: F.ORGANIZE, into: "blur" },
  { scene: F.SETTINGS, into: "carry" },
  { scene: F.DASHBOARD, into: "blur" },
  { scene: F.LOCK, into: "blur" },
];

/** The whole film: one student's evening, scene by scene, on the paper ground. */
export function Showcase() {
  const { fps } = useVideoConfig();
  const frames = (s: number) => Math.round(s * fps);
  const timing = linearTiming({ durationInFrames: frames(TRANSITION) });
  return (
    <AbsoluteFill>
      <Ground />
      <TransitionSeries>
        <TransitionSeries.Sequence name="Lesson" durationInFrames={frames(LESSON_SECONDS)}>
          <Lesson />
        </TransitionSeries.Sequence>
        {SCENES.flatMap(({ scene, into }) => [
          <TransitionSeries.Transition key={scene.name + "-in"} presentation={into === "blur" ? blurSwap() : carry()} timing={timing} />,
          <TransitionSeries.Sequence key={scene.name} name={scene.name} durationInFrames={frames(sceneSeconds(scene))}>
            <Feature {...scene} />
          </TransitionSeries.Sequence>,
        ])}
        <TransitionSeries.Transition presentation={blurSwap()} timing={timing} />
        <TransitionSeries.Sequence name="End card" durationInFrames={frames(END_SECONDS)}>
          <EndCard />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
}

export const SHOWCASE_SECONDS =
  LESSON_SECONDS + SCENES.reduce((s, x) => s + sceneSeconds(x.scene) - TRANSITION, 0) + END_SECONDS - TRANSITION;
