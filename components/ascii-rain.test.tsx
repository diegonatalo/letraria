import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiRain } from "@/components/ascii-rain";

describe("AsciiRain", () => {
  const rafs = vi.fn(() => 1);
  let fillText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    rafs.mockClear();
    vi.stubGlobal("requestAnimationFrame", rafs);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    fillText = vi.fn();
    const ctx = new Proxy({ fillText } as Record<string | symbol, unknown>, {
      get: (target, key) => (key in target ? target[key] : () => {}),
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    });
    vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(160);
    vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(160);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("desenha a ~9 fps com um timer, sem acordar a página a 60 fps", () => {
    render(<AsciiRain />);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(110 * 40);
    expect(fillText).toHaveBeenCalled();
    expect(rafs).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(1);
  });

  it("para com a aba oculta e volta quando ela reaparece", () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(<AsciiRain />);
    vi.advanceTimersByTime(110);
    expect(vi.getTimerCount()).toBe(0);

    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(vi.getTimerCount()).toBe(1);
  });

  it("com movimento reduzido não anima", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<AsciiRain />);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("para o timer ao sair da página", () => {
    const { unmount } = render(<AsciiRain />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
