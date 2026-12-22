// Builds the website in ../site (landing page + live demo) with this folder's packages.
// The demo imports the app's own code through "@/", so it always shows the current screens.
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const SITE = path.resolve(import.meta.dirname, "../site");
const APP = path.resolve(import.meta.dirname, "src");

/** Tailwind looks for class names under Vite's root (the site); the app's are in frontend/src. */
const appClasses: Plugin = {
  name: "tailwind-app-classes",
  enforce: "pre",
  transform(code, id) {
    if (!id.replaceAll("\\", "/").endsWith("/src/styles/index.css")) return null;
    return { code: `${code}\n@source "../";\n`, map: null };
  },
};

export default defineConfig({
  root: SITE,
  base: "./", // works at andreispdev.github.io/fused/ and at any other address
  plugins: [appClasses, react(), tailwindcss()],
  resolve: {
    alias: {
      "@fontsource-variable": path.resolve(
        import.meta.dirname,
        "node_modules/@fontsource-variable",
      ),
      "@": APP,
    },
  },
  server: { port: 5180, strictPort: true, fs: { allow: [path.dirname(SITE)] } },
  preview: { port: 5181, strictPort: true },
  build: {
    outDir: path.join(SITE, "dist"),
    emptyOutDir: true,
    target: "es2022",
    chunkSizeWarningLimit: 1600, // the demo is the whole app; it loads only when it's needed
    rollupOptions: {
      input: { index: path.join(SITE, "index.html"), demo: path.join(SITE, "demo/index.html") },
    },
  },
});
