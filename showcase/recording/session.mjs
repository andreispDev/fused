// The whole demo, one clip per feature, in one browser session so each clip builds on the last.
import { openBrowser, page, startRecording, sleep } from "./rec.mjs";
import path from "node:path";

const PROPS = path.resolve("props");
const only = (process.env.CLIPS || "").split(",").filter(Boolean);
const b = await openBrowser(process.cwd() + "/edge-profile");
const p = page(b);
await p.goto(); await p.setScheme("light"); await p.goto();
const answered = `!document.querySelector('[aria-label=Stop]') && [...document.querySelectorAll('button')].filter(e => e.innerText.trim() === 'Copy').length >= N`;
const copies = () => p.js(`[...document.querySelectorAll('button')].filter(e => e.innerText.trim() === 'Copy').length`);
const waitAnswer = async (before) => p.waitUntil(answered.replace("N", String(before + 1)), 300000);

// Re-recording a later clip alone: open the lesson chat it builds on.
if (only.length && !only.includes("lesson") && (only.includes("clearer") || only.includes("explain"))) {
  await p.click("nav button", "What is photosynthesis?", { startsWith: true });
  await sleep(1500);
}

async function clip(name, body) {
  if (only.length && !only.includes(name)) return;
  const rec = await startRecording(b, `clips/${name}`);
  p.resetEvents();
  await sleep(700);
  try { await body(); } catch (e) { console.error(name, "FAILED:", e.message); }
  await sleep(900);
  console.log(name, await rec.stop(p.events()), "frames");
}

await clip("lesson", async () => {
  await p.click("textarea", null);
  await p.type("Explain photosynthesis simply");
  await sleep(300); await p.enter();
  await waitAnswer(0);
  await sleep(1200);
  for (let i = 0; i < 8; i++) { await p.scrollChat(-500, 500); }
  await sleep(900);
  for (let i = 0; i < 9; i++) { await p.scrollChat(330, 900); await sleep(600); }
  await p.click("summary, button", "Show answer", { startsWith: true });
  await sleep(1800);
});

await clip("clearer", async () => {
  const n = await copies();
  await p.scrollChat(4000, 600);
  await p.click("summary", "Make it clearer", { startsWith: true, last: true });
  await sleep(500);
  await p.click("label", "Table");
  await sleep(300);
  await p.click("label", "Real-life scenario");
  await sleep(400);
  await p.click("button", "Explain again", { startsWith: true });
  // The old answer folds away, so wait for the stream to stop rather than count answers.
  await sleep(3000);
  await p.waitUntil("!document.querySelector('[aria-label=Stop]')", 300000);
  await sleep(800);
  for (let i = 0; i < 6; i++) { await p.scrollChat(-380, 800); await sleep(500); }
  await sleep(1200);
});

await clip("explain", async () => {
  await p.scrollChat(-6000, 700);
  await sleep(500);
  await p.selectPhrase("carbon dioxide");
  await sleep(700);
  await p.click("button", "Explain “", { startsWith: true });
  await p.waitUntil(`document.querySelector('[role=dialog]') && document.querySelector('[role=dialog]').innerText.length > 120 && !/Explaining|Thinking/.test(document.querySelector('[role=dialog]').innerText)`, 120000);
  await sleep(3000);
  await p.key("Escape", "Escape", 27);
  await sleep(600);
});

await clip("grammar", async () => {
  await p.click("textarea", null);
  await p.type("photosynthesis make plants to grows because they uses the sunlight", 70);
  await p.waitFor("button", "Apply all", {}, 120000);
  await sleep(2500);
  await p.click("button", "Apply all");
  // The pane re-checks and the button moves up; click it only once it has settled.
  await p.waitFor("p, div, span", "No issues", {}, 60000);
  await sleep(1200);
  await p.click("button", "Better ways to say it");
  await p.waitFor('ul[aria-label="Better ways to say it"]', null, {}, 240000);
  await sleep(3500);
  await p.click("textarea", null);
  await p.clearComposer();
  await sleep(600);
});

await clip("document", async () => {
  await p.js(`document.querySelector('textarea')?.value`).then((v) => v && console.error("composer not empty:", v));
  await p.click("button", "New chat");
  await sleep(800);
  await p.click("button", "Attach");
  await p.attach(path.join(PROPS, "biology-chapter-3.pdf"));
  await p.waitFor("*", "4 pages", { startsWith: true }, 180000);
  await sleep(1200);
  await p.click("textarea", null);
  await p.type("What does a plant need for photosynthesis?");
  let n = await copies(); await p.enter(); await waitAnswer(n);
  await sleep(1500);
  await p.click("button", "Sources", { startsWith: true, last: true });
  await sleep(2500);
  await p.click("textarea", null);
  await p.type("Who won the 2022 World Cup?");
  n = await copies(); await p.enter(); await waitAnswer(n);
  await sleep(3000);
});

await clip("picture", async () => {
  await p.click("button", "New chat");
  await sleep(800);
  await p.click("button", "Attach");
  await p.attach(path.join(PROPS, "whiteboard.png"));
  await p.waitUntil(`!/Reading|Indexing|Processing/i.test(document.body.innerText.slice(0, 100000)) && [...document.querySelectorAll('button')].some(e => e.innerText.trim() === 'Summarize')`, 240000);
  await sleep(1200);
  await p.click("textarea", null);
  await p.type("What will the quiz on Friday be about?");
  const n = await copies(); await p.enter(); await waitAnswer(n);
  await sleep(3000);
});

await clip("search", async () => {
  await p.moveTo(900, 500, 300);
  p.log("key", { key: "Ctrl+K" });
  await p.key("k", "KeyK", 75, 2);
  await sleep(900);
  await p.type("carbon dioxide", 70);
  await sleep(2500);
  const hit = await p.js(`(() => { const d = document.querySelector('[role=dialog]'); const el = d && [...d.querySelectorAll('button')].find(b => /carbon dioxide/i.test(b.innerText) && b.innerText.length > 20); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (hit) await p.clickAt(hit.x, hit.y);
  await sleep(2500);
});

await clip("organize", async () => {
  const title = await p.js(`[...document.querySelectorAll('button[aria-label^="Options for"]')].map(e => e.getAttribute('aria-label')).find(l => /photosynth/i.test(l)) || ''`);
  await p.click(`button[aria-label="${title}"]`, null);
  await sleep(500);
  await p.click("[role=menuitem]", "Move to folder");
  await sleep(700);
  await p.click("[role=dialog] button", "Biology");
  await sleep(2000);
});

await clip("settings", async () => {
  await p.click("button", "Settings");
  await sleep(1500);
  for (const tab of ["Documents", "Grammar", "Model", "Appearance"]) { await p.click("[role=dialog] button, [role=tab]", tab); await sleep(1600); }
  await p.click("[role=dialog] button, label", "Dark");
  await sleep(2500);
  await p.click("[role=dialog] button, label", "Light");
  await sleep(1200);
  await p.key("Escape", "Escape", 27);
  await sleep(500);
});

await clip("dashboard", async () => {
  await p.click("button", "Dashboard");
  await sleep(5000);
  await p.key("Escape", "Escape", 27);
  await sleep(500);
});

await clip("lock", async () => {
  await p.click("button", "Settings");
  await sleep(1000);
  await p.click("[role=dialog] button, [role=tab]", "Security");
  await sleep(1000);
  let f = await p.findInput("New PIN (4 to 12 digits)"); await p.clickAt(f.x, f.y); await p.type("2468", 120);
  f = await p.findInput("Type it again"); await p.clickAt(f.x, f.y); await p.type("2468", 120);
  await p.click("button", "Turn on the lock");
  await sleep(2000);
  await p.click("button", "Lock now", { startsWith: true });
  await sleep(2500);
  f = await p.findInput("PIN"); await p.clickAt(f.x, f.y); await p.type("2468", 160);
  await p.click("button", "Unlock");
  await sleep(2500);
});

// Document mode stays on the rails: open the sources, then ask something the PDF never mentions.
await clip("refusal", async () => {
  const chat = await p.js(`(() => { const el = [...document.querySelectorAll('nav li button')].find(e => /pdf|Photosynthesis R|Plants Need/i.test(e.innerText)); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (chat) await p.clickAt(chat.x, chat.y);
  await sleep(1500);
  await p.scrollChat(4000, 600);
  await p.click("summary", "Sources", { startsWith: true, last: true });
  await sleep(2500);
  await p.click("textarea", null);
  await p.type("Who won the 2022 World Cup?");
  const n = await copies(); await p.enter();
  await p.waitUntil("[...document.querySelectorAll('main *')].some(e => e.childElementCount === 0 && /not in the document/i.test(e.textContent))", 60000);
  await sleep(3000);
});

b.close(); process.exit(0);
