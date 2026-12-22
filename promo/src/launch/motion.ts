// Frame-based motion: springs for entrances, and a camera built from overlapping spring moves.
import { spring } from "remotion";
import { FPS } from "./brand";

/** 0 → 1 spring that starts at `at`; no bounce unless `bouncy`. */
export const rise = (frame: number, at: number, dur = 24, bouncy = false) =>
  spring({ frame: frame - at, fps: FPS, durationInFrames: dur, config: bouncy ? { damping: 13, mass: 0.7 } : { damping: 200 } });

/** In at `from`, out before `to`: 0 → 1 → 0. */
export const inOut = (frame: number, from: number, to: number, dur = 16) =>
  rise(frame, from, dur) * (1 - rise(frame, to - dur, dur));

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** Slow at both ends: for moves that start from rest and must not jump (camera, wipes). */
export const glide = (frame: number, at: number, dur: number) => {
  const p = Math.min(1, Math.max(0, (frame - at) / dur));
  return p * p * p * (p * (p * 6 - 15) + 10);
};

/** Window point (px, py) is held at screen point (cx, cy), zoomed by s and tilted by rx / ry. */
export type Pose = { px: number; py: number; s: number; cx: number; cy: number; rx: number; ry: number };
export type Move = { at: number; dur: number; to: Partial<Pose> };

/** Moves may overlap: each one bends the path that the moves before it made. */
export function cameraAt(frame: number, start: Pose, moves: Move[]): Pose {
  return moves.reduce((pose, move) => {
    const p = glide(frame, move.at, move.dur);
    const to = { ...pose, ...move.to };
    const m = (k: keyof Pose) => mix(pose[k], to[k], p);
    // Zoom blends in log space, so pushing in and pulling out feel even.
    const s = Math.exp(mix(Math.log(pose.s), Math.log(to.s), p));
    return { px: m("px"), py: m("py"), s, cx: m("cx"), cy: m("cy"), rx: m("rx"), ry: m("ry") };
  }, start);
}
