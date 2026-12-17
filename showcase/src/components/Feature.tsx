import { AbsoluteFill } from "remotion";
import type { CameraKey } from "../lib/camera";
import type { ClipData, Segment } from "../lib/clip";
import { ClipShot } from "./ClipShot";
import { Label } from "./Label";

export type LabelSpec = { text: string; at: number; out: number; x?: number; y?: number; dark?: boolean };

type Props = {
  clip: string;
  data: ClipData;
  segments: Segment[];
  camera: CameraKey[];
  labels: LabelSpec[];
};

/** One feature: the real clip, the camera on the part that acts, and the phrases that name it. */
export function Feature({ clip, data, segments, camera, labels }: Props) {
  return (
    <AbsoluteFill>
      <ClipShot clip={clip} data={data} segments={segments} camera={camera} />
      {labels.map((l) => (
        <Label key={l.text} text={l.text} at={l.at} out={l.out} x={l.x ?? 56} y={l.y ?? 150} dark={l.dark} />
      ))}
    </AbsoluteFill>
  );
}
