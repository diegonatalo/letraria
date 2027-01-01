import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiArtwork } from "@/components/ascii-artwork";
import { AsciiHeart } from "@/components/ascii-heart";
import { HydrangeaBouquet } from "@/components/hydrangea-bouquet";
import { LilyBouquet } from "@/components/lily-bouquet";
import { motionPause } from "@/hooks/use-motion-paused";

// O relógio das telas de desenho: a abertura com a pausa ligada e a volta a uma tela escondida.
const SCREENS: { name: string; screen: ReactNode; replay: string }[] = [
  { name: "A Noite Estrelada", screen: <AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />, replay: "Repetir o zoom" },
  { name: "Coração", screen: <AsciiHeart />, replay: "Repetir" },
  { name: "Lírios", screen: <LilyBouquet />, replay: "Repetir" },
  { name: "Buquê de flores", screen: <HydrangeaBouquet />, replay: "Repetir" },
];

const START = 1000;
const LONG = 60_000; // bem depois do fim de qualquer introdução

let now = START;
let glyphs = 0;
let frames = new Map<number, FrameRequestCallback>();
let resized = () => {};
let images: { onload: (() => void) | null }[] = [];

/** Avança o relógio e roda um quadro; devolve quantos caracteres ele desenhou. */
const frameAfter = (ms: number) => {
  now += ms;
  glyphs = 0;
  const due = [...frames.values()];
  frames.clear();
  act(() => due.forEach((frame) => frame(now)));
  return glyphs;
};

/** Só existe durante a introdução. */
const skipButton = () => screen.queryByRole("button", { name: "Pular a introdução" });

/** Põe a aba em segundo plano ou de volta à frente, como o navegador faz. */
const setHidden = (hidden: boolean) => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
  act(() => document.dispatchEvent(new Event("visibilitychange")));
};

/** Na pintura, o desenho só começa quando a imagem carrega. */
const loadImage = () => act(() => images.at(-1)?.onload?.());

describe.each(SCREENS)("$name", ({ name, screen: ui, replay }) => {
  beforeEach(() => {
    now = START;
    glyphs = 0;
    frames = new Map();
    images = [];
    let id = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => {
      frames.set(++id, frame);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => frames.delete(handle));
    class NoopObserver {
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal(
      "ResizeObserver",
      class extends NoopObserver {
        constructor(onResize: () => void) {
          super();
          resized = onResize;
        }
      },
    );
    vi.stubGlobal("IntersectionObserver", NoopObserver);
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        naturalWidth = 4;
        naturalHeight = 3;
        constructor() {
          images.push(this);
        }
      },
    );
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    // O jsdom não tem canvas: um contexto 2D que aceita tudo e conta o que foi desenhado (caracteres, ou
    // pixels acesos nos buquês, que montam as letras numa imagem). Sem WebGL2.
    const ctx = new Proxy({ canvas: {} } as Record<string | symbol, unknown>, {
      get: (target, key) => {
        if (key === "fillText") return () => glyphs++;
        if (key === "measureText") return () => ({ width: parseFloat(String(target.font).split(" ")[1]) * 0.6 });
        if (key === "getImageData") return (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(200) });
        if (key === "createImageData") return (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
        if (key === "putImageData")
          return ({ data }: ImageData) => {
            for (let i = 0; i < data.length; i += 4) if (Math.max(data[i], data[i + 1], data[i + 2]) > 20) glyphs++;
          };
        return key in target ? target[key] : () => {};
      },
      set: (target, key, value) => {
        target[key] = value;
        return true;
      },
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((type: string) =>
      type === "2d" ? ctx : null) as unknown as HTMLCanvasElement["getContext"]);
  });
  afterEach(() => {
    act(() => motionPause.set(false));
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("o rodapé, com título e controles, fica visível e clicável desde o início da introdução", () => {
    render(ui);
    loadImage();
    frameAfter(100);
    expect(skipButton()).toBeInTheDocument();
    const footer = screen.getByRole("heading", { name }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    expect(footer.className).not.toMatch(/opacity-0|pointer-events-none/);
    expect(footer).toContainElement(screen.getByRole("button", { name: "Pausar animação" }));
  });

  it.runIf(["Lírios", "Buquê de flores"].includes(name))("pronto, desenha a cada 2 quadros da tela; na introdução, em todos", () => {
    render(ui);
    frameAfter(2000);
    expect(frameAfter(17)).toBeGreaterThan(0);
    frameAfter(LONG);
    expect(frameAfter(17)).toBe(0);
    expect(frameAfter(17)).toBeGreaterThan(0);
  });

  it("aberta com a pausa ligada, já nasce pronta, e Repetir recomeça", async () => {
    motionPause.set(true);
    render(ui);
    loadImage();
    expect(frameAfter(0)).toBeGreaterThan(500);
    expect(skipButton()).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: replay }));
    expect(motionPause.get()).toBe(false);
    frameAfter(16);
    expect(skipButton()).toBeInTheDocument();
  });

  it("ao mudar de tamanho, redesenha na hora, sem deixar o canvas vazio até o próximo quadro", () => {
    render(ui);
    loadImage();
    frameAfter(LONG);
    glyphs = 0;
    act(() => resized());
    expect(glyphs).toBeGreaterThan(500);
    expect(frames.size).toBeLessThanOrEqual(1);
  });

  it("tirar a pausa segue do quadro final", () => {
    motionPause.set(true);
    render(ui);
    loadImage();
    const ready = frameAfter(0);
    now += LONG;
    act(() => motionPause.set(false));
    expect(frameAfter(16)).toBeGreaterThan(ready * 0.9);
    expect(skipButton()).not.toBeInTheDocument();
  });

  it("voltar à tela escondida (Activity) não recomeça a animação", () => {
    const { rerender } = render(<Activity mode="visible">{ui}</Activity>);
    loadImage();
    frameAfter(0);
    const ready = frameAfter(LONG);
    expect(ready).toBeGreaterThan(500);

    rerender(<Activity mode="hidden">{ui}</Activity>);
    rerender(<Activity mode="visible">{ui}</Activity>);
    expect(frameAfter(0)).toBeGreaterThan(ready * 0.9);
  });

  it("pausada em outra tela no meio da introdução, volta pronta e com os controles", () => {
    const { rerender } = render(<Activity mode="visible">{ui}</Activity>);
    loadImage();
    frameAfter(100);
    expect(skipButton()).toBeInTheDocument();

    rerender(<Activity mode="hidden">{ui}</Activity>);
    act(() => motionPause.set(true));
    rerender(<Activity mode="visible">{ui}</Activity>);
    expect(frameAfter(0)).toBeGreaterThan(500);
    expect(skipButton()).not.toBeInTheDocument();
  });

  it("aberta numa aba em segundo plano, a introdução espera a aba aparecer", () => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    render(ui);
    loadImage();
    now += LONG;
    setHidden(false);
    frameAfter(100);
    expect(skipButton()).toBeInTheDocument();
    frameAfter(LONG);
    expect(skipButton()).not.toBeInTheDocument();
  });

  it("trocar de aba no meio da introdução retoma de onde estava", () => {
    render(ui);
    loadImage();
    frameAfter(100);
    setHidden(true);
    now += LONG;
    setHidden(false);
    frameAfter(100);
    expect(skipButton()).toBeInTheDocument();
  });
});
