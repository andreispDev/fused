import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

// Code outside a feature may only import it through its index.ts (its public API).
// Imports inside one feature are not checked.
const toFeatureIndex = { to: { element: { type: "feature", fileInternalPath: "index.ts" } } };

export default defineConfig(
  { ignores: ["dist", "node_modules"] },
  js.configs.recommended,
  tseslint.configs.strict,
  // Plain scripts copied as-is into the build (they run in the browser).
  { files: ["public/**/*.js"], languageOptions: { globals: globals.browser } },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh, boundaries },
    settings: {
      "import/resolver": { typescript: { alwaysTryTypes: true } },
      // Each folder is an "element" with a role (CLAUDE.md "Rules for the frontend structure").
      "boundaries/elements": [
        { type: "app", pattern: "src/app" },
        { type: "layout", pattern: "src/layout" },
        { type: "feature", pattern: "src/features/*", capture: ["featureName"] },
        { type: "shared", pattern: "src/shared" },
        { type: "test-setup", pattern: "src/test" },
      ],
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-explicit-any": "error",
      // Who may import whom. shared never imports features; features meet only via index.ts.
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: [{ to: { element: { types: ["layout", "shared"] } } }, toFeatureIndex],
            },
            {
              from: { element: { type: "layout" } },
              allow: [{ to: { element: { type: "shared" } } }, toFeatureIndex],
            },
            {
              from: { element: { type: "feature" } },
              allow: [{ to: { element: { type: "shared" } } }, toFeatureIndex],
            },
            {
              from: { element: { type: "shared" } },
              allow: { to: { element: { type: "shared" } } },
            },
            {
              // The test setup wraps every test in the app's UI provider.
              from: { element: { type: "test-setup" } },
              allow: { to: { element: { type: "shared" } } },
            },
          ],
        },
      ],
    },
  },
  prettier,
);
