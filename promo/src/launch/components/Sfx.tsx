import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";

export type Sound = "whoosh" | "swell" | "click" | "typing" | "pop" | "tick" | "chime" | "thump";

/** One sound effect that starts on frame `at` (files are made by tools/make-sfx.mjs). */
export const Sfx = ({ sound, at, volume = 0.5, frames = 60 }: { sound: Sound; at: number; volume?: number; frames?: number }) => (
  <Sequence name={`Sound: ${sound}`} from={at} durationInFrames={frames} layout="none">
    <Audio src={staticFile(`sfx/${sound}.wav`)} volume={volume} />
  </Sequence>
);
