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

const STATES = ["error", "warning", "success", "info", "destructive"] as const;
const each = <T>(value: T) => Object.fromEntries(STATES.map((state) => [state, value]));

/** Saas UI's preset, recolored to the app's black, white and gray (no hue anywhere). */
const grayscale = defineConfig({
  // Tailwind's reset already runs; a second one would fight it.
  preflight: false,
  globalCss: { body: { colorPalette: "accent" } },
  theme: {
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
          ...each(token("--color-muted")),
        },
        fg: {
          DEFAULT: token("--color-fg"),
          muted: token("--color-fg-muted"),
          subtle: token("--color-fg-subtle"),
          emphasized: token("--color-fg"),
          inverted: token("--color-bg"),
          ...each(token("--color-fg")),
        },
        border: {
          DEFAULT: token("--color-border"),
          muted: token("--color-border"),
          subtle: token("--color-border"),
          emphasized: token("--color-border-strong"),
          inverted: token("--color-fg"),
          ...each(token("--color-border-strong")),
        },
        accent: grayPalette,
        gray: grayPalette,
        ...each(grayPalette),
      },
    },
  },
});

export const system = createSystem(mergeConfigs(defaultConfig, grayscale));
