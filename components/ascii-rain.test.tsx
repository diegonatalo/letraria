import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiRain } from "@/components/ascii-rain";
import { motionPause } from "@/hooks/use-motion-paused";

describe("AsciiRain", () => {
  const rafs = vi.fn(() => 1);
  let fillText: ReturnType<typeof vi.fn>;
  let drawImage: ReturnType<typeof vi.fn>;
  let width = 160;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    rafs.mockClear();
    vi.stubGlobal("requestAnimationFrame", rafs);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    fillText = vi.fn();
    drawImage = vi.fn();
    width = 160;
    const ctx = new Proxy({ fillText, drawImage } as Record<string | symbol, unknown>, {
      get: (target, key) => (key in target ? target[key] : () => {}),
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    });
    vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockImplementation(() => width);
    vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(160);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  });
  afterEach(() => {
    act(() => motionPause.set(false));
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

  /** Muda a largura e avisa, como ao girar o celular. */
  const resizeTo = (next: number) => {
    width = next;
    window.dispatchEvent(new Event("resize"));
  };

  it("mudar o tamanho da janela não recomeça a chuva", () => {
    render(<AsciiRain />);
    vi.advanceTimersByTime(110 * 6);
    fillText.mockClear();
    vi.advanceTimersByTime(110);
    const falling = fillText.mock.calls.length;
    expect(falling).toBeGreaterThan(0);

    // O dobro de colunas: as novas caem junto com as antigas.
    resizeTo(320);
    fillText.mockClear();
    vi.advanceTimersByTime(110);
    expect(fillText.mock.calls.length).toBeGreaterThanOrEqual(falling);
  });

  it("pausada, ao mudar o tamanho o quadro congelado continua lá, sem andar", () => {
    const { container } = render(<AsciiRain />);
    vi.advanceTimersByTime(110 * 6);
    act(() => motionPause.set(true));
    fillText.mockClear();

    drawImage.mockClear();
    resizeTo(320);
    const canvas = container.querySelector("canvas")!;
    expect(canvas.width).toBe(320);
    const copies = drawImage.mock.calls.filter(([source]) => source !== canvas);
    expect(copies.map(([, x]) => x)).toEqual([0, 160]);
    expect(fillText).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("com o mesmo tamanho, o canvas não é apagado", () => {
    const { container } = render(<AsciiRain />);
    const clear = vi.spyOn(container.querySelector("canvas")!, "width", "set");
    resizeTo(160);
    expect(clear).not.toHaveBeenCalled();
  });

  it("aberta já pausada, mostra a chuva parada em vez de um fundo vazio", () => {
    motionPause.set(true);
    render(<AsciiRain />);
    expect(fillText).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
