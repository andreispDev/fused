// Renders stills of the bundled film at the given seconds, with one browser: node tools/stills.mjs 3 24.5 …
import path from "node:path";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const serveUrl = path.resolve("build");
const times = process.argv.slice(2).map(Number);
const browser = await openBrowser("chrome");
const composition = await selectComposition({ serveUrl, id: "Film", puppeteerInstance: browser });
for (const t of times) {
  const frame = Math.round(t * composition.fps);
  const output = path.resolve("out/s", `t${String(t).replace(".", "_")}.png`);
  await renderStill({ serveUrl, composition, frame, output, puppeteerInstance: browser, scale: Number(process.env.SCALE ?? 0.5), timeoutInMilliseconds: 90_000 });
  console.log("still", t, output);
}
await browser.close({ silent: true });
