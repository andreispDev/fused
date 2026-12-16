import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement, type ComponentType, type ReactNode } from "react";
import { afterEach, vi } from "vitest";
import { UiProvider } from "../shared/components/setup/provider/provider";

// jsdom has no layout, so it has no scrollIntoView; the tab list calls it on arrow keys.
Element.prototype.scrollIntoView = vi.fn();

// Saas UI (Chakra / Ark) asks for these browser features, which jsdom lacks.
class NoResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= NoResizeObserver as unknown as typeof ResizeObserver;
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

// Every test renders inside the Saas UI provider, like the app (app/providers.tsx).
vi.mock("@testing-library/react", async (importOriginal) => {
  const testing = await importOriginal<typeof import("@testing-library/react")>();
  type Options = Parameters<typeof testing.render>[1];
  const render = (ui: ReactNode, options?: Options) => {
    const Inner = options?.wrapper as ComponentType<{ children: ReactNode }> | undefined;
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(UiProvider, null, Inner ? createElement(Inner, null, children) : children);
    return testing.render(ui, { ...options, wrapper });
  };
  return { ...testing, render };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
