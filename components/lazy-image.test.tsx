import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiPainting } from "@/components/ascii-painting";
import { AsciiThumb } from "@/components/ascii-thumb";
import { motionPause } from "@/hooks/use-motion-paused";
import { IMAGE_FAILED, NEAR_SCREEN } from "@/lib/ascii";

// O jsdom não baixa imagens nem tem IntersectionObserver: os dois são simulados.
class FakeImage {
  static made: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  naturalWidth = 4;
  naturalHeight = 3;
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
  /** Simula a chegada do elemento perto da tela (ou dentro dela). */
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
const viewports = () => FakeObserver.made.filter((o) => o.options?.rootMargin !== NEAR_SCREEN);

/** Contexto 2D falso que aceita tudo e grava os textos desenhados. */
const fakeCtx = () => {
  const texts: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => {
      if (key in target) return target[key];
      if (key === "getImageData") return () => ({ data: new Uint8ClampedArray(48) });
      if (key === "fillText") return (text: string) => texts.push(text);
      return () => {};
    },
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  return texts;
};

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

  it("se a imagem falha, desenha o aviso no lugar da pintura", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(220);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(160);
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    const texts = fakeCtx();
    render(ui());
    viewports()[0]?.enter();
    loaders()[0].enter();
    act(() => FakeImage.made[0].onerror?.());
    while (frames.length) frames.shift()!(0);
    expect(texts).toEqual([IMAGE_FAILED]);
  });

  it("descarta os callbacks da imagem ao sair da página", () => {
    const { unmount } = render(ui());
    loaders()[0].enter();
    unmount();
    expect(FakeImage.made[0].onload).toBeNull();
    expect(FakeImage.made[0].onerror).toBeNull();
  });

  it("para de observar ao sair da página antes de carregar", () => {
    const { unmount } = render(ui());
    unmount();
    expect(loaders()[0].disconnected).toBe(true);
    expect(FakeImage.made[0].src).toBe("");
  });
});

describe("AsciiPainting com movimento reduzido", () => {
  const frames: FrameRequestCallback[] = [];

  beforeEach(() => {
    FakeImage.made = [];
    FakeObserver.made = [];
    frames.length = 0;
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    fakeCtx();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const run = () => act(() => frames.shift()!(performance.now()));

  it.each([
    ["sem visita", undefined],
    ["com visita", [{ x: 0.5, y: 0.5 }]],
  ])("%s, desenha só sob demanda, sem loop de rAF", (_, tour) => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<AsciiPainting src="/obras/o-grito-thumb.jpg" tour={tour} />);
    viewports()[0].enter();
    loaders()[0].enter();
    act(() => FakeImage.made[0].onload?.());

    // Um quadro para a pintura que chegou, e nenhum depois dele.
    expect(frames).toHaveLength(1);
    run();
    expect(frames).toHaveLength(0);
  });

  it("com animação, o loop continua enquanto está visível", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    render(<AsciiPainting src="/obras/o-grito-thumb.jpg" tour={[{ x: 0.5, y: 0.5 }]} />);
    viewports()[0].enter();
    loaders()[0].enter();
    act(() => FakeImage.made[0].onload?.());
    run();
    run();
    expect(frames).toHaveLength(1);
  });
});

describe("AsciiThumb com Pausar animação", () => {
  const frames = new Map<number, FrameRequestCallback>();

  beforeEach(() => {
    FakeImage.made = [];
    FakeObserver.made = [];
    frames.clear();
    let id = 0;
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.set(++id, cb);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => frames.delete(handle));
    fakeCtx();
  });
  afterEach(() => {
    act(() => motionPause.set(false));
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const renderCard = () => {
    render(
      <a href="#o-grito">
        <AsciiThumb src="/obras/o-grito-thumb.jpg" />
      </a>,
    );
    loaders()[0].enter();
    act(() => FakeImage.made[0].onload?.());
    return screen.getByRole("link");
  };

  it("com a pausa ligada, focar o cartão não começa a cintilação", () => {
    motionPause.set(true);
    const card = renderCard();
    act(() => card.focus());
    expect(frames.size).toBe(0);
  });

  it("pausar para a cintilação em andamento, e continuar a retoma", () => {
    const card = renderCard();
    act(() => card.focus());
    expect(frames.size).toBe(1);
    act(() => motionPause.set(true));
    expect(frames.size).toBe(0);
    act(() => motionPause.set(false));
    expect(frames.size).toBe(1);
    act(() => card.blur());
    expect(frames.size).toBe(0);
  });
});
