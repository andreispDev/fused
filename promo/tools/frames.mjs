// Stills of any composition by frame, 4 at a time: node tools/frames.mjs Launch 0 45 120 …
import path from "node:path";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const [id, ...frames] = process.argv.slice(2);
const serveUrl = path.resolve("build");
const browser = await openBrowser("chrome");
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser });
const queue = frames.map(Number);
const worker = async () => {
  for (let frame = queue.shift(); frame !== undefined; frame = queue.shift()) {
    const output = path.resolve("out/s", `${id}-${String(frame).padStart(4, "0")}.png`);
    await renderStill({
      serveUrl, composition, frame, output, puppeteerInstance: browser, scale: Number(process.env.SCALE ?? 0.5), timeoutInMilliseconds: 90_000,
      onBrowserLog: (log) => log.type === "error" && console.log(`[${frame}]`, log.text.slice(0, 300)),
    });
  }
};
await Promise.all([worker(), worker(), worker(), worker()]);
await browser.close({ silent: true });
