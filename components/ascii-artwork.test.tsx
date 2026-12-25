import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiArtwork } from "@/components/ascii-artwork";
import { motionPause } from "@/hooks/use-motion-paused";

// O jsdom não baixa imagens: este Image guarda cada instância para o teste disparar o erro.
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

const last = () => FakeImage.made[FakeImage.made.length - 1];

/** Contexto 2D falso que aceita tudo, sem WebGL2 (a obra cai no canvas 2D), e observers que não disparam. */
const stubCanvas = () => {
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => {
      if (key in target) return target[key];
      if (key === "measureText") return () => ({ width: 60 });
      if (key === "getImageData") return () => ({ data: new Uint8ClampedArray(48) });
      return () => {};
    },
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((type: string) =>
    type === "2d" ? ctx : null) as unknown as HTMLCanvasElement["getContext"]);
  class NoopObserver {
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("ResizeObserver", NoopObserver);
};

describe("AsciiArtwork", () => {
  beforeEach(() => {
    FakeImage.made = [];
    vi.stubGlobal("Image", FakeImage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mostra o carregamento enquanto a imagem não chega", () => {
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    expect(screen.getByText("carregando a pintura…")).toBeInTheDocument();
    expect(last().src).toBe("/obras/noite.jpg");
  });

  it("avisa quando a imagem falha e tenta de novo pelo botão", async () => {
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    const first = last();
    act(() => first.onerror?.());

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a pintura.");
    expect(screen.queryByText("carregando a pintura…")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("carregando a pintura…")).toBeInTheDocument();
    expect(last()).not.toBe(first);
    expect(last().src).toBe("/obras/noite.jpg");
    // A tentativa anterior foi descartada: um erro atrasado dela não volta a mostrar o aviso.
    expect(first.onerror).toBeNull();
    // O botão sumiu: o foco vai para o título, não para o <body>.
    expect(screen.getByRole("heading", { name: "A Noite Estrelada" })).toHaveFocus();
  });

  it("o botão de tela cheia diz quando vai sair dela", () => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: true });
    let current: Element | null = null;
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => current });
    try {
      render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
      expect(screen.getByRole("button", { name: "Tela cheia" })).toBeInTheDocument();

      current = document.documentElement;
      act(() => document.dispatchEvent(new Event("fullscreenchange")));
      expect(screen.getByRole("button", { name: "Sair da tela cheia" })).toBeInTheDocument();

      current = null; // o Esc do navegador também sai da tela cheia
      act(() => document.dispatchEvent(new Event("fullscreenchange")));
      expect(screen.getByRole("button", { name: "Tela cheia" })).toBeInTheDocument();
    } finally {
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled;
      delete (document as { fullscreenElement?: Element | null }).fullscreenElement;
    }
  });

  it("com o painel Sobre aberto, a área da obra e o link da galeria ficam inertes", async () => {
    const user = userEvent.setup();
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" about={["Contexto."]} />);
    const canvas = screen.getByRole("img", { name: "A Noite Estrelada em arte ASCII animada" });
    const back = screen.getByRole("link", { name: /Galeria/ });
    expect(back).toHaveAttribute("href", "/app");
    expect(canvas.parentElement).not.toHaveAttribute("inert");
    expect(back).not.toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: /Sobre a obra/ }));
    expect(screen.getByRole("dialog", { name: "Sobre A Noite Estrelada" })).toBeInTheDocument();
    expect(canvas.parentElement).toHaveAttribute("inert");
    expect(back).toHaveAttribute("inert");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(canvas.parentElement).not.toHaveAttribute("inert");
    expect(back).not.toHaveAttribute("inert");
  });
  it("com movimento reduzido, não há introdução, e um clique na obra não a começa", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    const footer = screen.getByRole("heading", { name: "A Noite Estrelada" }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    // A obra já nasce completa: não há zoom para repetir.
    expect(screen.queryByRole("button", { name: "Repetir o zoom", hidden: true })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("img", { name: "A Noite Estrelada em arte ASCII animada" }));
    expect(footer).not.toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();
  });

  it("com animação, o rodapé tem Pausar e Repetir desde o início", () => {
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    const footer = screen.getByRole("heading", { name: "A Noite Estrelada" }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Repetir o zoom" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pausar animação" })).toHaveAttribute("aria-pressed", "false");
  });

  it("Pular a introdução termina a introdução e leva o foco ao título", async () => {
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    await userEvent.click(screen.getByRole("button", { name: "Pular a introdução" }));
    const title = screen.getByRole("heading", { name: "A Noite Estrelada" });
    expect(title).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();
  });

  it("pular enquanto a pintura carrega abre a obra já no quadro final", async () => {
    stubCanvas();
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    try {
      render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
      await userEvent.click(screen.getByRole("button", { name: "Pular a introdução" }));
      act(() => last().onload?.());
      act(() => frames.shift()!(performance.now()));
      expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("Repetir o zoom mantém o foco no botão", async () => {
    const user = userEvent.setup();
    render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    await user.click(screen.getByRole("button", { name: "Pular a introdução" }));
    const replay = screen.getByRole("button", { name: "Repetir o zoom" });
    await user.click(replay);
    expect(replay).toHaveFocus();
    expect(replay.closest("footer")).not.toHaveAttribute("inert");
  });

  it("clicar na pintura repete o zoom, mas não desfaz a pausa", async () => {
    const { container } = render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
    await userEvent.click(screen.getByRole("button", { name: "Pular a introdução" }));
    const picture = container.querySelector("canvas")!;

    act(() => motionPause.set(true));
    await userEvent.click(picture);
    expect(motionPause.get()).toBe(true);
    expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();

    act(() => motionPause.set(false));
    await userEvent.click(picture);
    expect(screen.getByRole("button", { name: "Pular a introdução" })).toBeInTheDocument();
  });

  it("voltar a uma obra escondida (Activity) não baixa a pintura de novo nem reinicia o zoom", () => {
    // O jsdom não tem canvas, WebGL nem os observers: um rAF que não roda o loop.
    // O que importa aqui é o efeito de carga.
    stubCanvas();
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    try {
      const artwork = <AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />;
      const { rerender } = render(<Activity mode="visible">{artwork}</Activity>);
      act(() => last().onload?.());
      expect(FakeImage.made).toHaveLength(1);
      expect(screen.queryByText("carregando a pintura…")).not.toBeInTheDocument();

      rerender(<Activity mode="hidden">{artwork}</Activity>);
      rerender(<Activity mode="visible">{artwork}</Activity>);
      // Nenhum Image novo: o onload que zerava o relógio do zoom não roda de novo.
      expect(FakeImage.made).toHaveLength(1);
      expect(screen.queryByText("carregando a pintura…")).not.toBeInTheDocument();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it("sem WebGL2, terminado o zoom o canvas 2D desacelera para ~15 fps", () => {
    stubCanvas();
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const timeouts = vi.spyOn(window, "setTimeout");
    try {
      render(<AsciiArtwork src="/obras/noite.jpg" title="A Noite Estrelada" credit="Van Gogh, 1889" />);
      act(() => last().onload?.());
      const start = performance.now();
      const step = (seconds: number) => act(() => frames.shift()!(start + seconds * 1000));

      // Durante o zoom, um quadro por rAF.
      step(1);
      expect(frames).toHaveLength(1);
      expect(timeouts).not.toHaveBeenCalledWith(expect.any(Function), 66);

      // Obra completa: o próximo quadro espera o timer, não o rAF.
      step(60);
      expect(frames).toHaveLength(0);
      expect(timeouts).toHaveBeenCalledWith(expect.any(Function), 66);
    } finally {
      vi.restoreAllMocks();
    }
  });
});
