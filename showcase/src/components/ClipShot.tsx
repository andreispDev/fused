import { Video } from "@remotion/media";
import type React from "react";
import { Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { cameraAt, type CameraKey } from "../lib/camera";
import { sourceTime, type ClipData, type Segment } from "../lib/clip";
import { APP, FRAME } from "../theme";
import { Cursor } from "./Cursor";

type Props = {
  clip: string;
  data: ClipData;
  segments: Segment[];
  camera: CameraKey[];
  cursor?: boolean;
  /** Extra layers drawn in app px, moving with the camera (e.g. a highlight on a control). */
  children?: React.ReactNode;
};

/** The real app window playing a recorded clip, with the camera and the real cursor on top. */
export function ClipShot({ clip, data, segments, camera, cursor = true, children }: Props) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const scale = (APP.shown / APP.width) * cameraAt(camera, t).z;
  const cam = fillFrame(cameraAt(camera, t), scale);
  let start = 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: APP.width,
        height: APP.height,
        transformOrigin: "0 0",
        translate: `${FRAME.width / 2 - cam.x * scale}px ${FRAME.height / 2 - cam.y * scale}px`,
        scale: String(scale),
        borderRadius: 14,
        overflow: "hidden",
        background: "#fff",
        boxShadow: "0 1px 2px rgba(0,0,0,.06), 0 24px 60px -12px rgba(0,0,0,.28), 0 0 0 1px rgba(0,0,0,.07)",
      }}
    >
      {segments.map((seg, i) => {
        const from = Math.round(start * fps);
        start += seg.dur;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.round(start * fps) - from} layout="none">
            <Video
              src={staticFile(`clips/${clip}.mp4`)}
              muted
              trimBefore={Math.round(seg.src * fps)}
              playbackRate={seg.rate}
              style={{ position: "absolute", inset: 0, width: APP.width, height: APP.height }}
            />
          </Sequence>
        );
      })}
      {children}
      {cursor && <Cursor data={data} at={sourceTime(segments, t)} scale={scale} />}
    </div>
  );
}

/** Once the window is bigger than the frame, never let its edges show. */
function fillFrame(cam: { x: number; y: number; z: number }, scale: number) {
  const halfW = FRAME.width / 2 / scale;
  const halfH = FRAME.height / 2 / scale;
  const x = APP.width * scale >= FRAME.width ? Math.min(Math.max(cam.x, halfW), APP.width - halfW) : cam.x;
  const y = APP.height * scale >= FRAME.height ? Math.min(Math.max(cam.y, halfH), APP.height - halfH) : cam.y;
  return { ...cam, x, y };
}
