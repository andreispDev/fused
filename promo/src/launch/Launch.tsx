// The one-minute launch video: eight scenes back to back, plus a quiet music bed.
import { Audio } from "@remotion/media";
import { AbsoluteFill, Series, staticFile } from "remotion";
import "../film.css";
import { COPY } from "./copy";
import { ASSISTANT_FRAMES, AssistantScene } from "./scenes/AssistantScene";
import { CLOSING_FRAMES, ClosingScene } from "./scenes/ClosingScene";
import { CODE_FRAMES, CodeScene } from "./scenes/CodeScene";
import { DASHBOARD_FRAMES, DashboardScene } from "./scenes/DashboardScene";
import { FEATURES_FRAMES, FeaturesScene } from "./scenes/FeaturesScene";
import { INTRO_FRAMES, IntroScene } from "./scenes/IntroScene";
import { PRIVACY_FRAMES, PrivacyScene } from "./scenes/PrivacyScene";
import { WORK_FRAMES, WorkScene } from "./scenes/WorkScene";

export const LAUNCH_FRAMES =
  INTRO_FRAMES + DASHBOARD_FRAMES + FEATURES_FRAMES + WORK_FRAMES + CODE_FRAMES + ASSISTANT_FRAMES + PRIVACY_FRAMES + CLOSING_FRAMES;

// premountFor 0: the scenes share one app (its stores are global), so only one may be mounted.
export const Launch = () => (
  <AbsoluteFill style={{ background: "#0b0b0b" }}>
    <Series>
      <Series.Sequence name="1 Introduction" durationInFrames={INTRO_FRAMES} premountFor={0}>
        <IntroScene {...COPY.intro} />
      </Series.Sequence>
      <Series.Sequence name="2 Dashboard" durationInFrames={DASHBOARD_FRAMES} premountFor={0}>
        <DashboardScene {...COPY.dashboard} />
      </Series.Sequence>
      <Series.Sequence name="3 Core features" durationInFrames={FEATURES_FRAMES} premountFor={0}>
        <FeaturesScene documents={COPY.documents} grammar={COPY.grammar} today={COPY.today} />
      </Series.Sequence>
      <Series.Sequence name="4 Documents and projects" durationInFrames={WORK_FRAMES} premountFor={0}>
        <WorkScene templates={COPY.templates} notes={COPY.notes} />
      </Series.Sequence>
      <Series.Sequence name="5 Code check" durationInFrames={CODE_FRAMES} premountFor={0}>
        <CodeScene problems={COPY.problems} fixes={COPY.fixes} />
      </Series.Sequence>
      <Series.Sequence name="6 AI assistant" durationInFrames={ASSISTANT_FRAMES} premountFor={0}>
        <AssistantScene {...COPY.assistant} />
      </Series.Sequence>
      <Series.Sequence name="7 Privacy" durationInFrames={PRIVACY_FRAMES} premountFor={0}>
        <PrivacyScene {...COPY.privacy} />
      </Series.Sequence>
      <Series.Sequence name="8 Closing" durationInFrames={CLOSING_FRAMES} premountFor={0}>
        <ClosingScene {...COPY.closing} />
      </Series.Sequence>
    </Series>
    <Audio name="Music bed" src={staticFile("sfx/bed.wav")} volume={0.22} />
  </AbsoluteFill>
);
