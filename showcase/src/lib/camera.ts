import { interpolate } from "remotion";
import { APP, ease } from "../theme";

/** From `t` (scene seconds) the camera moves over `dur` seconds to look at (x, y) in app px at zoom z. */
export type CameraKey = { t: number; x: number; y: number; z: number; dur?: number };

export type CameraState = { x: number; y: number; z: number };

/** Where the camera is at scene second t: each key eases from the state before it. */
export const cameraAt = (keys: CameraKey[], t: number): CameraState => {
  let state: CameraState = { x: keys[0].x, y: keys[0].y, z: keys[0].z };
  for (const key of keys.slice(1)) {
    const p = interpolate(t, [key.t, key.t + (key.dur ?? 0.55)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: ease.move,
    });
    state = {
      x: state.x + (key.x - state.x) * p,
      y: state.y + (key.y - state.y) * p,
      z: state.z * Math.pow(key.z / state.z, p), // zoom eases perceptually
    };
  }
  return state;
};

/** Whole app in view, centred. */
export const WIDE: Omit<CameraKey, "t"> = { x: APP.width / 2, y: APP.height / 2, z: 1 };
