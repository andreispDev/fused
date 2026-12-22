// Makes every sound in the launch video from math (no samples, no licenses): node tools/make-sfx.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const RATE = 48_000;
const OUT = "public/sfx";
let seed = 7;
const noise = () => ((seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647) * 2 - 1;
const sin = (f, t) => Math.sin(2 * Math.PI * f * t);

/** Renders fn(t, channel) for `seconds`, scales the peak to `peak`, saves 16-bit stereo WAV. */
function save(name, seconds, peak, makeVoice) {
  const n = Math.round(seconds * RATE);
  const data = [0, 1].map((ch) => {
    const voice = makeVoice(ch);
    return Float64Array.from({ length: n }, (_, i) => voice(i / RATE));
  });
  const top = Math.max(...data.map((d) => d.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-9)));
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) for (const ch of [0, 1]) buf.writeInt16LE(Math.round((data[ch][i] / top) * peak * 32_767), 44 + i * 4 + ch * 2);
  writeFileSync(`${OUT}/${name}.wav`, buf);
}

/** Air: noise through a low-pass whose cutoff moves over time. */
const air = (cutoff, level) => () => {
  let a = 0, b = 0;
  return (t) => {
    const k = 1 - Math.exp((-2 * Math.PI * cutoff(t)) / RATE);
    a += k * (noise() - a);
    b += k * (a - b);
    return b * level(t);
  };
};
const hump = (t, peak, len) => (t < peak ? (t / peak) ** 2 : Math.max(0, 1 - (t - peak) / (len - peak)) ** 2);

mkdirSync(OUT, { recursive: true });
save("whoosh", 0.8, 0.6, air((t) => 300 + 2200 * hump(t, 0.3, 0.8), (t) => hump(t, 0.3, 0.8)));
save("swell", 1.3, 0.6, air((t) => 200 + 1500 * hump(t, 0.8, 1.3), (t) => hump(t, 0.8, 1.3)));
save("click", 0.09, 0.6, () => (t) => (noise() * 0.5 + sin(1900, t)) * Math.exp(-t * 180) + 0.5 * sin(320, t) * Math.exp(-t * 90));
save("pop", 0.2, 0.5, () => (t) => sin(420 + 260 * Math.exp(-t * 40), t) * Math.exp(-t * 32) * Math.min(1, t * 900));
save("tick", 0.12, 0.45, () => (t) => (sin(1320, t) + 0.4 * sin(2640, t)) * Math.exp(-t * 55) * Math.min(1, t * 1500));
save("thump", 0.7, 0.8, () => (t) => sin(52 + 40 * Math.exp(-t * 22), t) * Math.exp(-t * 7) * Math.min(1, t * 200));
save("typing", 3, 0.5, () => {
  // Uneven gaps between keys, the same in both ears.
  const keys = [];
  for (let t = 0.01, i = 0; t < 2.95; i++) { keys.push([t, 0.65 + 0.35 * Math.abs(Math.sin(i * 2.4)), 1500 + 500 * Math.sin(i * 1.7)]); t += 0.062 + 0.026 * Math.sin(i * 3.1); }
  return (t) => keys.reduce((sum, [at, vol, f]) => {
    const d = t - at;
    return d < 0 || d > 0.03 ? sum : sum + vol * (noise() * 0.7 + sin(f, d) * 0.4) * Math.exp(-d * 260);
  }, 0);
});
const bell = (f, from, decay) => (t) => (t < from ? 0 : (sin(f, t - from) + 0.25 * sin(f * 2.01, t - from)) * Math.exp(-(t - from) * decay) * Math.min(1, (t - from) * 120));
save("chime", 2.4, 0.55, (ch) => {
  const voices = [bell(293.66, 0, 2.2), bell(440, 0.09 + ch * 0.004, 2), bell(587.33, 0.18, 1.8)];
  return (t) => voices.reduce((s, v) => s + v(t), 0) * Math.min(1, (2.4 - t) * 4);
});
// A quiet bed under the whole video: slow open chords that change every ten seconds and end on
// the first one (D), brighter for the last six seconds.
const BED = 60;
const CHORDS = [
  [73.42, 110, 146.83, 220, 293.66], // D
  [61.74, 92.5, 146.83, 185, 293.66], // B minor
  [48.999, 98, 146.83, 196, 293.66], // G
  [55, 110, 164.81, 220, 277.18], // A
  [48.999, 98, 146.83, 196, 293.66], // G
  [73.42, 110, 146.83, 220, 293.66], // D
];
const STEP = BED / CHORDS.length;
const CROSS = 1.2; // seconds each side of a change
const ease = (p) => Math.sin((Math.min(1, Math.max(0, p)) * Math.PI) / 2);
save("bed", BED, 0.5, (ch) => (t) => {
  const fade = Math.min(1, t / 2) * Math.min(1, (BED - t) / 2.5);
  const lift = Math.min(1, Math.max(0, (t - (BED - 6)) / 1.5));
  return fade * CHORDS.reduce((sum, notes, c) => {
    const start = c === 0 ? 1 : ease((t - (c * STEP - CROSS)) / (2 * CROSS));
    const end = c === CHORDS.length - 1 ? 1 : ease(((c + 1) * STEP + CROSS - t) / (2 * CROSS));
    if (start * end === 0) return sum;
    return sum + start * end * notes.reduce((s, f, i) => {
      const wave = 0.6 + 0.4 * sin(0.07 + i * 0.023, t + i * 3 + ch * 1.5);
      return s + ((wave * (i > 2 ? 0.45 + 0.55 * lift : 1)) / (i + 1.4)) * (sin(f * (1 + (ch ? 0.0008 : -0.0008)), t) + 0.18 * sin(f * 2, t));
    }, 0);
  }, 0);
});
