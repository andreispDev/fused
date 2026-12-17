// Record the real app in headless Edge: real clicks and typing, every frame kept with its time.
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export const APP = "http://localhost:8124/";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser(profileDir) {
  const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=9334", "--window-size=1440,900",
    `--user-data-dir=${profileDir}`, "--hide-scrollbars", "--force-color-profile=srgb",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows", "--disable-features=CalculateNativeWinOcclusion", "about:blank"]);
  let ws;
  for (let i = 0; i < 40 && !ws; i++) {
    await sleep(500);
    try {
      const page = (await (await fetch("http://127.0.0.1:9334/json")).json()).find((p) => p.type === "page");
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
    } catch {}
  }
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
    if (m.method) listeners.forEach((l) => l(m));
  });
  const send = (method, params = {}) =>
    new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const b = { send, listeners, close: () => { ws.close(); edge.kill(); } };
  await send("Page.enable");
  await send("DOM.enable");
  await send("Page.bringToFront");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  return b;
}

export function page(b) {
  const js = async (code) => {
    const r = await b.send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + " :: " + code.slice(0, 80));
    return r.result?.result?.value;
  };
  let events = [];
  let mouse = { x: 720, y: 450 };
  const log = (kind, extra = {}) => events.push({ t: Date.now() / 1000, kind, ...extra });
  const mouseEvent = (type, x, y, extra = {}) =>
    b.send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...extra });

  const api = {
    js,
    log,
    async goto(url = APP) { await b.send("Page.navigate", { url }); await sleep(2500); },
    async setScheme(scheme) { await js(`localStorage.setItem('color-scheme', '${scheme}')`); },
    /** Centre of the first element matching a CSS selector and (optionally) its exact text. */
    async find(selector, text, { startsWith = false, last = false } = {}) {
      return js(`(() => {
        const all = [...document.querySelectorAll(${JSON.stringify(selector)})].filter(e => {
          if (${JSON.stringify(text ?? null)} === null) return true;
          const t = (e.innerText || e.textContent || e.getAttribute('aria-label') || '').trim();
          return ${startsWith} ? t.startsWith(${JSON.stringify(text ?? "")}) : t === ${JSON.stringify(text ?? "")};
        }).filter(e => e.getClientRects().length);
        const el = ${last} ? all[all.length - 1] : all[0];
        if (!el) return null;
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
      })()`);
    },
    /** Centre of the input that a <label> with this text points to. */
    async findInput(labelText) {
      return js(`(() => {
        const l = [...document.querySelectorAll('label')].find(e => e.innerText.trim() === ${JSON.stringify(labelText)});
        const el = l && (document.getElementById(l.htmlFor) || l.querySelector('input'));
        if (!el) return null;
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);
    },
    /** Drag across a phrase in the answers to highlight it, like a reader would. */
    async selectPhrase(phrase) {
      let r = await api.findWord(phrase);
      if (!r) {
        // Bring the first visible copy to the middle, the way a reader scrolls to it.
        await js(`(() => { const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); let n;
          while ((n = w.nextNode())) { if (n.data.includes(${JSON.stringify(phrase)}) && !n.parentElement.closest('details:not([open]), form') && n.parentElement.checkVisibility()) { n.parentElement.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } } })()`);
        await sleep(1200);
        r = await api.findWord(phrase);
      }
      if (!r) throw new Error("phrase not found: " + phrase);
      await api.moveTo(r.left + 1, r.y, 500);
      log("click", { x: r.left + 1, y: r.y });
      await mouseEvent("mousePressed", r.left + 1, r.y, { clickCount: 1 });
      const steps = 14;
      for (let i = 1; i <= steps; i++) {
        await mouseEvent("mouseMoved", r.left + 1 + (r.right - r.left - 2) * (i / steps), r.y, { buttons: 1 });
        await sleep(28);
      }
      log("move", { x: r.right - 1, y: r.y, from: { x: r.left + 1, y: r.y }, ms: 400 });
      await mouseEvent("mouseReleased", r.right - 1, r.y, { clickCount: 1 });
      mouse = { x: r.right - 1, y: r.y };
    },
    /** Where a phrase first appears inside the chat's messages (not the sidebar or composer). */
    async findWord(word) {
      return js(`(() => {
        const walker = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          const i = n.data.indexOf(${JSON.stringify(word)});
          if (i < 0 || n.parentElement.closest('aside, nav, textarea, form, [role=dialog], details:not([open])')) continue;
          const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${word.length});
          const b = r.getBoundingClientRect();
          if (b.width && b.top > 60 && b.bottom < 760) return { x: b.left + b.width / 2, y: b.top + b.height / 2, left: b.left, right: b.right };
        }
        return null;
      })()`);
    },
    async waitFor(selector, text, opts = {}, timeoutMs = 20000) {
      const end = Date.now() + timeoutMs;
      while (Date.now() < end) {
        const hit = await api.find(selector, text, opts);
        if (hit) return hit;
        await sleep(300);
      }
      throw new Error(`timed out waiting for ${selector} ${text ?? ""}`);
    },
    async waitUntil(code, timeoutMs = 180000) {
      const end = Date.now() + timeoutMs;
      while (Date.now() < end) { if (await js(code)) return; await sleep(400); }
      throw new Error("timed out: " + code.slice(0, 80));
    },
    /** Glide the mouse to a point (real moves, so hover states show), like a hand would. */
    async moveTo(x, y, ms = 450) {
      const steps = Math.max(6, Math.round(ms / 16));
      const from = { ...mouse };
      log("move", { x, y, from, ms });
      for (let i = 1; i <= steps; i++) {
        const p = i / steps;
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        await mouseEvent("mouseMoved", from.x + (x - from.x) * e, from.y + (y - from.y) * e, { button: "none" });
        await sleep(ms / steps);
      }
      mouse = { x, y };
    },
    async clickAt(x, y, { clickCount = 1, moveMs = 450 } = {}) {
      await api.moveTo(x, y, moveMs);
      await sleep(120);
      log("click", { x, y });
      for (let c = 1; c <= clickCount; c++) {
        await mouseEvent("mousePressed", x, y, { clickCount: c });
        await sleep(60);
        await mouseEvent("mouseReleased", x, y, { clickCount: c });
        await sleep(40);
      }
    },
    async click(selector, text, opts = {}) {
      const hit = await api.waitFor(selector, text, opts);
      await api.clickAt(hit.x, hit.y, opts);
      return hit;
    },
    async type(text, perCharMs = 55) {
      log("type", { text });
      for (const ch of text) {
        await b.send("Input.insertText", { text: ch });
        await sleep(perCharMs + (ch === " " ? 30 : 0));
      }
    },
    async key(key, code, keyCode, modifiers = 0, commands = undefined) {
      const base = { key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, modifiers, ...(commands ? { commands } : {}) };
      await b.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
      if (key === "Enter") await b.send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...base });
      await b.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    },
    /** Empty the composer the way a person would: select all, delete. */
    async clearComposer() {
      await api.key("a", "KeyA", 65, 2, ["selectAll"]);
      await api.key("Backspace", "Backspace", 8);
    },
    async enter() { log("key", { key: "Enter" }); await api.key("Enter", "Enter", 13); },
    async attach(file) {
      const { root } = (await b.send("DOM.getDocument")).result;
      const { nodeId } = (await b.send("DOM.querySelector", { nodeId: root.nodeId, selector: 'input[type=file]' })).result;
      log("attach", { file: path.basename(file) });
      await b.send("DOM.setFileInputFiles", { nodeId, files: [file] });
    },
    /** Scroll the chat's message list smoothly by dy CSS px. */
    async scrollChat(dy, ms = 1200) {
      const steps = Math.round(ms / 16);
      log("scroll", { dy, ms });
      for (let i = 0; i < steps; i++) {
        await js(`(() => { const s = [...document.querySelectorAll('main *, [role=main] *, div')].filter(e => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; if (s) s.scrollTop += ${dy / steps}; })()`);
        await sleep(16);
      }
    },
    resetEvents() { events = []; },
    events: () => events,
  };
  return api;
}

/** Record every painted frame (with its time) into dir until stop() is called. */
export async function startRecording(b, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const frames = [];
  const onFrame = async (m) => {
    if (m.method !== "Page.screencastFrame") return;
    const { data, metadata, sessionId } = m.params;
    const file = `f${String(frames.length).padStart(5, "0")}.jpg`;
    writeFileSync(path.join(dir, file), Buffer.from(data, "base64"));
    frames.push({ file, t: metadata.timestamp });
    b.send("Page.screencastFrameAck", { sessionId });
  };
  b.listeners.push(onFrame);
  await b.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: 2880, maxHeight: 1800, everyNthFrame: 1 });
  const startedAt = Date.now() / 1000;
  return {
    startedAt,
    async stop(events) {
      await sleep(400);
      await b.send("Page.stopScreencast");
      b.listeners.splice(b.listeners.indexOf(onFrame), 1);
      writeFileSync(path.join(dir, "frames.json"), JSON.stringify({ startedAt, frames, events }, null, 1));
      return frames.length;
    },
  };
}
