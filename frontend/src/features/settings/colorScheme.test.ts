import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { COLOR_SCHEME_KEY, readColorScheme, saveColorScheme } from "./colorScheme";

function metaContent() {
  return document.querySelector('meta[name="color-scheme"]')?.getAttribute("content");
}

describe("color scheme", () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
    localStorage.clear();
  });
  afterEach(() => localStorage.clear());

  it("follows the system when nothing is saved", () => {
    expect(readColorScheme()).toBe("system");
  });

  it("pins dark in the meta tag and remembers it", () => {
    saveColorScheme("dark");

    expect(metaContent()).toBe("dark");
    expect(localStorage.getItem(COLOR_SCHEME_KEY)).toBe("dark");
    expect(readColorScheme()).toBe("dark");
  });

  it("going back to system forgets the saved choice", () => {
    saveColorScheme("light");
    saveColorScheme("system");

    expect(metaContent()).toBe("light dark");
    expect(localStorage.getItem(COLOR_SCHEME_KEY)).toBeNull();
  });

  it("ignores unknown saved values", () => {
    localStorage.setItem(COLOR_SCHEME_KEY, "purple");

    expect(readColorScheme()).toBe("system");
  });
});
