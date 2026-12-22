import { Composition, Folder } from "remotion";
import { Film, FILM_FRAMES } from "./film/Film";
import { COPY } from "./launch/copy";
import { Launch, LAUNCH_FRAMES } from "./launch/Launch";
import { ASSISTANT_FRAMES, AssistantScene } from "./launch/scenes/AssistantScene";
import { CLOSING_FRAMES, ClosingScene } from "./launch/scenes/ClosingScene";
import { CODE_FRAMES, CodeScene } from "./launch/scenes/CodeScene";
import { DASHBOARD_FRAMES, DashboardScene } from "./launch/scenes/DashboardScene";
import { FEATURES_FRAMES, FeaturesScene } from "./launch/scenes/FeaturesScene";
import { INTRO_FRAMES, IntroScene } from "./launch/scenes/IntroScene";
import { PRIVACY_FRAMES, PrivacyScene } from "./launch/scenes/PrivacyScene";
import { WORK_FRAMES, WorkScene } from "./launch/scenes/WorkScene";

const HD = { fps: 30, width: 1920, height: 1080 };

export const RemotionRoot = () => (
  <>
    <Composition id="Launch" component={Launch} durationInFrames={LAUNCH_FRAMES} {...HD} />
    <Folder name="Launch-scenes">
      <Composition id="Intro" component={IntroScene} durationInFrames={INTRO_FRAMES} defaultProps={COPY.intro} {...HD} />
      <Composition id="Dashboard" component={DashboardScene} durationInFrames={DASHBOARD_FRAMES} defaultProps={COPY.dashboard} {...HD} />
      <Composition id="Features" component={FeaturesScene} durationInFrames={FEATURES_FRAMES} defaultProps={{ documents: COPY.documents, grammar: COPY.grammar, today: COPY.today }} {...HD} />
      <Composition id="Work" component={WorkScene} durationInFrames={WORK_FRAMES} defaultProps={{ templates: COPY.templates, notes: COPY.notes }} {...HD} />
      <Composition id="Code" component={CodeScene} durationInFrames={CODE_FRAMES} defaultProps={{ problems: COPY.problems, fixes: COPY.fixes }} {...HD} />
      <Composition id="Assistant" component={AssistantScene} durationInFrames={ASSISTANT_FRAMES} defaultProps={COPY.assistant} {...HD} />
      <Composition id="Privacy" component={PrivacyScene} durationInFrames={PRIVACY_FRAMES} defaultProps={COPY.privacy} {...HD} />
      <Composition id="Closing" component={ClosingScene} durationInFrames={CLOSING_FRAMES} defaultProps={COPY.closing} {...HD} />
    </Folder>
    <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} {...HD} />
  </>
);
