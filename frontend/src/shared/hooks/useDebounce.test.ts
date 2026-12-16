import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDebounce } from "./useDebounce";

describe("useDebounce", () => {
  afterEach(() => vi.useRealTimers());

  it("updates only after the value stops changing for the delay", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 600), {
      initialProps: { value: "s" },
    });

    rerender({ value: "sh" });
    act(() => vi.advanceTimersByTime(400));
    rerender({ value: "she" });
    act(() => vi.advanceTimersByTime(400));
    expect(result.current).toBe("s");

    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe("she");
  });
});
