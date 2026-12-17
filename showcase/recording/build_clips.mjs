// Turn each recorded clip (frames + times) into a 30 fps MP4 and a timing file for the video.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const only = process.argv.slice(2);
mkdirSync(path.join(root, "public/clips"), { recursive: true });
mkdirSync(path.join(root, "src/clips"), { recursive: true });

for (const name of readdirSync(path.join(root, "recording/clips"))) {
  if (name === "test" || (only.length && !only.includes(name))) continue;
  const dir = path.join(root, "recording/clips", name);
  if (!existsSync(path.join(dir, "frames.json"))) continue;
  const { frames, events } = JSON.parse(readFileSync(path.join(dir, "frames.json"), "utf8"));
  const t0 = frames[0].t;
  const lines = frames.map((f, i) => {
    const next = frames[i + 1]?.t ?? f.t + 1 / 30;
    return `file '${f.file}'\nduration ${Math.max(next - f.t, 0.001).toFixed(4)}`;
  });
  lines.push(`file '${frames[frames.length - 1].file}'`);
  writeFileSync(path.join(dir, "list.txt"), lines.join("\n"));
  const out = path.join(root, "public/clips", `${name}.mp4`);
  execFileSync("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
    "-i", path.join(dir, "list.txt"), "-fps_mode", "cfr", "-r", "30", "-vf", "scale=2880:1800",
    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", out],
    { cwd: root, stdio: "inherit", shell: true });
  const seconds = frames[frames.length - 1].t - t0;
  const timed = events.map((e) => ({ ...e, t: +(e.t - t0).toFixed(3) }));
  writeFileSync(path.join(root, "src/clips", `${name}.json`), JSON.stringify({ seconds: +seconds.toFixed(2), events: timed }, null, 1));
  console.log(name, seconds.toFixed(1) + "s", events.length, "events");
}
