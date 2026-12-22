// The live demo: Fused's real screens (frontend/src) on sample data. Nothing leaves this page.
import "./demo.css";
import { installRoutes } from "./router";
import { CHAT_ROUTES } from "./routes/chat";
import { CODE_ROUTES } from "./routes/code";
import { PROJECT_ROUTES } from "./routes/projects";
import { TOOL_ROUTES } from "./routes/tools";
import { isSceneId, showScene } from "./scenes";
import type { ReadyMessage, SceneMessage } from "./types";

const isEmbedded = window.parent !== window;
document.documentElement.classList.toggle("is-embedded", isEmbedded);

installRoutes([
  ...CHAT_ROUTES,
  ...PROJECT_ROUTES,
  ...CODE_ROUTES,
  ...TOOL_ROUTES,
]);

const wanted = new URLSearchParams(window.location.search).get("show");
void showScene(isSceneId(wanted) ? wanted : "lesson");
await import("@/main"); // after the routes are in place: the app fetches as soon as it starts

window.addEventListener("message", (event: MessageEvent<SceneMessage>) => {
  if (
    event.origin !== window.location.origin ||
    event.data?.type !== "fused-demo:show"
  )
    return;
  if (isSceneId(event.data.scene)) void showScene(event.data.scene);
});
if (isEmbedded)
  window.parent.postMessage(
    { type: "fused-demo:ready" } satisfies ReadyMessage,
    window.location.origin,
  );
