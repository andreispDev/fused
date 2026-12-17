import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { interpolate } from "remotion";
import { ease } from "../theme";

type NoProps = Record<string, never>;

/** Blur swap on one stage: the old scene blurs out, the new one sharpens in; the ground never cuts. */
function BlurSwap({ children, presentationDirection, presentationProgress: p }: TransitionPresentationComponentProps<NoProps>) {
  const leaving = presentationDirection === "exiting";
  const opacity = leaving ? interpolate(p, [0, 0.55], [1, 0], { extrapolateRight: "clamp" }) : interpolate(p, [0.35, 1], [0, 1], { extrapolateLeft: "clamp" });
  const blur = leaving ? interpolate(p, [0, 0.55], [0, 10], { extrapolateRight: "clamp" }) : interpolate(p, [0.35, 1], [10, 0], { extrapolateLeft: "clamp" });
  return <div style={{ position: "absolute", inset: 0, opacity, filter: `blur(${blur}px)` }}>{children}</div>;
}

/** Carry across: the old scene shrinks back and fades while the new one arrives a little large and settles. */
function Carry({ children, presentationDirection, presentationProgress: p }: TransitionPresentationComponentProps<NoProps>) {
  if (presentationDirection === "exiting") {
    const q = ease.move(p);
    return <div style={{ position: "absolute", inset: 0, scale: String(1 - 0.08 * q), opacity: 1 - q, filter: `blur(${q * 6}px)` }}>{children}</div>;
  }
  const q = ease.arrive(p);
  return <div style={{ position: "absolute", inset: 0, scale: String(1.06 - 0.06 * q), opacity: Math.min(1, p * 1.6), filter: `blur(${(1 - q) * 8}px)` }}>{children}</div>;
}

export const blurSwap = (): TransitionPresentation<NoProps> => ({ component: BlurSwap, props: {} });
export const carry = (): TransitionPresentation<NoProps> => ({ component: Carry, props: {} });
