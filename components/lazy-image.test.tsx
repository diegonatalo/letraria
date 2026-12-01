import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiPainting } from "@/components/ascii-painting";
import { AsciiThumb } from "@/components/ascii-thumb";
import { NEAR_SCREEN } from "@/lib/ascii";

// O jsdom não baixa imagens nem tem IntersectionObserver: os dois são simulados.
class FakeImage {
  static made: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    FakeImage.made.push(this);
  }
}

class FakeObserver {
  static made: FakeObserver[] = [];
  targets: Element[] = [];
  disconnected = false;
  constructor(
    public callback: IntersectionObserverCallback,
    public options?: IntersectionObserverInit,
  ) {
    FakeObserver.made.push(this);
  }
  observe(el: Element) {
    this.targets.push(el);
  }
  disconnect() {
    this.disconnected = true;
  }
  /** Simula a chegada do elemento perto da tela. */
  enter() {
    const entries = this.targets.map((target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry);
    act(() => this.callback(entries, this as unknown as IntersectionObserver));
  }
}

class FakeResizeObserver {
  observe() {}
  disconnect() {}
}

const loaders = () => FakeObserver.made.filter((o) => o.options?.rootMargin === NEAR_SCREEN);

describe.each([
  ["AsciiPainting", () => <AsciiPainting src="/obras/o-grito-thumb.jpg" />],
  ["AsciiThumb", () => <AsciiThumb src="/obras/o-grito-thumb.jpg" />],
])("%s", (_, ui) => {
  beforeEach(() => {
    FakeImage.made = [];
    FakeObserver.made = [];
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("só baixa a imagem quando o quadro chega perto da tela", () => {
    render(ui());
    expect(FakeImage.made).toHaveLength(1);
    expect(FakeImage.made[0].src).toBe("");

    const [loader] = loaders();
    loader.enter();
    expect(FakeImage.made[0].src).toBe("/obras/o-grito-thumb.jpg");
    expect(loader.disconnected).toBe(true);
  });

  it("para de observar ao sair da página antes de carregar", () => {
    const { unmount } = render(ui());
    unmount();
    expect(loaders()[0].disconnected).toBe(true);
    expect(FakeImage.made[0].src).toBe("");
  });
});
