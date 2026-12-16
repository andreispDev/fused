import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// 127.0.0.1 (not "localhost") so Node doesn't try IPv6 ::1 while uvicorn listens on IPv4.
const BACKEND_URL = "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "@/" = src/ (the import style shadcn/ui's generated components use).
  resolve: { alias: { "@": "/src" } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": { target: BACKEND_URL } },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
