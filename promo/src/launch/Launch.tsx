// The 30-second launch video: five scenes back to back, plus a quiet music bed.
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import "../film.css";
import { COPY } from "./copy";
import { ASSISTANT_FRAMES, AssistantScene } from "./scenes/AssistantScene";
import { CLOSING_FRAMES, ClosingScene } from "./scenes/ClosingScene";
import { DASHBOARD_FRAMES, DashboardScene } from "./scenes/DashboardScene";
import { FEATURES_FRAMES, FeaturesScene } from "./scenes/FeaturesScene";
import { INTRO_FRAMES, IntroScene } from "./scenes/IntroScene";

const DASHBOARD_AT = INTRO_FRAMES;
const FEATURES_AT = DASHBOARD_AT + DASHBOARD_FRAMES;
const ASSISTANT_AT = FEATURES_AT + FEATURES_FRAMES;
const CLOSING_AT = ASSISTANT_AT + ASSISTANT_FRAMES;
export const LAUNCH_FRAMES = CLOSING_AT + CLOSING_FRAMES;

// premountFor 0: the scenes share one app (its stores are global), so only one may be mounted.
export const Launch = () => (
  <AbsoluteFill style={{ background: "#0b0b0b" }}>
    <Sequence name="1 Introduction" durationInFrames={INTRO_FRAMES} premountFor={0}>
      <IntroScene {...COPY.intro} />
    </Sequence>
    <Sequence name="2 Dashboard" from={DASHBOARD_AT} durationInFrames={DASHBOARD_FRAMES} premountFor={0}>
      <DashboardScene {...COPY.dashboard} />
    </Sequence>
    <Sequence name="3 Core features" from={FEATURES_AT} durationInFrames={FEATURES_FRAMES} premountFor={0}>
      <FeaturesScene documents={COPY.documents} grammar={COPY.grammar} today={COPY.today} />
    </Sequence>
    <Sequence name="4 AI assistant" from={ASSISTANT_AT} durationInFrames={ASSISTANT_FRAMES} premountFor={0}>
      <AssistantScene {...COPY.assistant} />
    </Sequence>
    <Sequence name="5 Closing" from={CLOSING_AT} durationInFrames={CLOSING_FRAMES} premountFor={0}>
      <ClosingScene {...COPY.closing} />
    </Sequence>
    <Audio name="Music bed" src={staticFile("sfx/bed.wav")} volume={0.22} />
  </AbsoluteFill>
);
