import { continueRender, delayRender, staticFile } from "remotion";

/** Inter, the same file the app bundles. Loaded once before any frame renders. */
const handle = delayRender("Loading Inter");
const face = new FontFace("Inter", `url(${staticFile("fonts/inter.woff2")}) format("woff2")`, {
  weight: "100 900",
});
face
  .load()
  .then(() => {
    document.fonts.add(face);
    continueRender(handle);
  })
  .catch(() => continueRender(handle));
