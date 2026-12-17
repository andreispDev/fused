/** A recorded clip's timing file: its length and the real clicks, moves and typing in it. */
export type ClipEvent = {
  t: number;
  kind: string;
  x?: number;
  y?: number;
  from?: { x: number; y: number };
  ms?: number;
  text?: string;
  key?: string;
};
export type ClipData = { seconds: number; events: ClipEvent[] };

/** One stretch of a clip: play `dur` scene seconds of it from source second `src` at `rate`. */
export type Segment = { dur: number; src: number; rate: number };

/** The source second shown at scene second t. */
export const sourceTime = (segments: Segment[], t: number): number => {
  let start = 0;
  for (const seg of segments) {
    if (t < start + seg.dur) return seg.src + (t - start) * seg.rate;
    start += seg.dur;
  }
  const last = segments[segments.length - 1];
  return last.src + last.dur * last.rate;
};

export const totalSeconds = (segments: Segment[]) => segments.reduce((sum, s) => sum + s.dur, 0);

/** The first event of a kind (optionally with this text), so scenes can time labels to it. */
export const eventTime = (data: ClipData, kind: string, text?: string): number => {
  const hit = data.events.find((e) => e.kind === kind && (text === undefined || e.text === text));
  return hit ? hit.t : 0;
};
