import { createSystem, defineConfig, mergeConfigs } from "@chakra-ui/react";
import { defaultConfig } from "@saas-ui/chakra-preset";

/** A token whose value is one of the app's CSS colors (index.css), so light/dark follow it. */
const token = (cssVar: string) => ({ value: `var(${cssVar})` });

/** One palette, all grays: black on white in light mode, white on dark gray in dark mode. */
const grayPalette = {
  solid: token("--color-primary"),
  contrast: token("--color-primary-fg"),
  fg: token("--color-fg"),
  muted: token("--color-muted"),
  subtle: token("--color-surface"),
  emphasized: token("--color-border-strong"),
  focusRing: token("--color-ring"),
  border: token("--color-border-strong"),
};

/** A status palette (red, green or amber) from the app's status colors. */
const statusPalette = (name: "danger" | "success" | "warning") => ({
  solid: token(`--color-${name}`),
  contrast: token("--color-danger-fg"),
  fg: token(`--color-${name}`),
  muted: token(`--color-${name}-soft`),
  subtle: token(`--color-${name}-soft`),
  emphasized: token(`--color-${name}-soft`),
  focusRing: token(`--color-${name}`),
  border: token(`--color-${name}`),
});

/** Saas UI's state names, matched to the app's status colors (info stays gray). */
const STATUS = {
  error: "danger",
  destructive: "danger",
  success: "success",
  warning: "warning",
} as const;
const byState = <T>(make: (name: "danger" | "success" | "warning") => T) =>
  Object.fromEntries(Object.entries(STATUS).map(([state, name]) => [state, make(name)]));

/** Saas UI's preset, recolored to the app's grays, plus red, green and amber for status. */
const grayscale = defineConfig({
  // Tailwind's reset already runs; a second one would fight it.
  preflight: false,
  globalCss: { body: { colorPalette: "accent" } },
  theme: {
    // Saas UI's corners use the app's scale: l1 small marks, l2 controls, l3 cards and windows.
    tokens: {
      radii: {
        l1: { value: "var(--radius-md)" },
        l2: { value: "var(--radius-lg)" },
        l3: { value: "var(--radius-xl)" },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: token("--color-bg"),
          surface: token("--color-surface"),
          elevated: token("--color-elevated"),
          panel: token("--color-elevated"),
          content: token("--color-bg"),
          inset: token("--color-muted"),
          overlay: token("--color-elevated"),
          muted: token("--color-muted"),
          subtle: token("--color-surface"),
          emphasized: token("--color-border"),
          inverted: token("--color-fg"),
          info: token("--color-muted"),
          ...byState((name) => token(`--color-${name}-soft`)),
        },
        fg: {
          DEFAULT: token("--color-fg"),
          muted: token("--color-fg-muted"),
          subtle: token("--color-fg-subtle"),
          emphasized: token("--color-fg"),
          inverted: token("--color-bg"),
          info: token("--color-fg"),
          ...byState((name) => token(`--color-${name}`)),
        },
        border: {
          DEFAULT: token("--color-border"),
          muted: token("--color-border"),
          subtle: token("--color-border"),
          emphasized: token("--color-border-strong"),
          inverted: token("--color-fg"),
          info: token("--color-border-strong"),
          ...byState((name) => token(`--color-${name}`)),
        },
        accent: grayPalette,
        gray: grayPalette,
        info: grayPalette,
        ...byState(statusPalette),
      },
    },
  },
});

export const system = createSystem(mergeConfigs(defaultConfig, grayscale));
