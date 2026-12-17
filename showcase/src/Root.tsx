import "./fonts";
import { Composition } from "remotion";
import { Showcase, SHOWCASE_SECONDS } from "./Showcase";

export const RemotionRoot = () => (
  <Composition
    id="Showcase"
    component={Showcase}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={Math.round(SHOWCASE_SECONDS * 30)}
  />
);
