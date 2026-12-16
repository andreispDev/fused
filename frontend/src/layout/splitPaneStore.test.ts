import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LEFT_PERCENT,
  MAX_LEFT_PERCENT,
  MIN_LEFT_PERCENT,
  useSplitPaneStore,
} from "./splitPaneStore";

describe("splitPaneStore", () => {
  beforeEach(() => {
    useSplitPaneStore.setState({ leftPercent: DEFAULT_LEFT_PERCENT, isRightCollapsed: false });
  });

  it("starts with chat at about 62%", () => {
    expect(useSplitPaneStore.getState().leftPercent).toBe(62);
  });

  it("never lets the chat pane go below the minimum or above the maximum", () => {
    const { setLeftPercent } = useSplitPaneStore.getState();

    setLeftPercent(5);
    expect(useSplitPaneStore.getState().leftPercent).toBe(MIN_LEFT_PERCENT);

    setLeftPercent(99);
    expect(useSplitPaneStore.getState().leftPercent).toBe(MAX_LEFT_PERCENT);
  });

  it("toggles the grammar pane open and closed", () => {
    useSplitPaneStore.getState().toggleRight();
    expect(useSplitPaneStore.getState().isRightCollapsed).toBe(true);

    useSplitPaneStore.getState().toggleRight();
    expect(useSplitPaneStore.getState().isRightCollapsed).toBe(false);
  });
});
