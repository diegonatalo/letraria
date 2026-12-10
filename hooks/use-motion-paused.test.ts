import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { motionPause, useMotionPaused } from "@/hooks/use-motion-paused";

afterEach(() => motionPause.set(false));

describe("motionPause", () => {
  it("pausa e continua, marcando o <html> para as animações em CSS", () => {
    motionPause.set(true);
    expect(motionPause.get()).toBe(true);
    expect(document.documentElement.dataset.motion).toBe("paused");
    motionPause.set(false);
    expect(motionPause.get()).toBe(false);
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });

  it("avisa quem assina só quando o estado muda", () => {
    const listener = vi.fn();
    const unsubscribe = motionPause.subscribe(listener);
    motionPause.set(true);
    motionPause.set(true);
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    motionPause.set(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("useMotionPaused acompanha o estado", () => {
    const { result } = renderHook(() => useMotionPaused());
    expect(result.current).toBe(false);
    act(() => motionPause.set(true));
    expect(result.current).toBe(true);
  });
});
