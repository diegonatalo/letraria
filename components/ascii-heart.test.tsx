import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiHeart } from "@/components/ascii-heart";
import { motionPause } from "@/hooks/use-motion-paused";

// O jsdom não desenha em canvas: um contexto que aceita qualquer chamada basta para montar a tela.
const fakeContext = () =>
  new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => (key in target ? target[key] : key === "measureText" ? () => ({ width: 8 }) : () => {}),
    set: (target, key, value) => {
      target[key] = value;
      return true;
    },
  });

const stubMotion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

describe("AsciiHeart", () => {
  beforeEach(() => {
    // Sem quadros: o loop de animação não roda, como numa tela que acabou de abrir.
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    class NoopObserver {
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", NoopObserver);
    vi.stubGlobal("IntersectionObserver", NoopObserver);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => fakeContext() as unknown as CanvasRenderingContext2D,
    );
  });
  afterEach(() => {
    motionPause.set(false);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("com movimento reduzido, não há introdução, e um clique no coração não a começa", async () => {
    stubMotion(true);
    render(<AsciiHeart />);
    const footer = screen.getByRole("heading", { name: "Coração" }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    // Não há o que repetir: o coração já é um quadro parado.
    expect(screen.queryByRole("button", { name: /Repetir/, hidden: true })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("img", { name: /coração desenhado/ }));
    expect(footer).not.toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();
  });

  it("com animação, o rodapé tem Pausar e Repetir desde o início", () => {
    stubMotion(false);
    render(<AsciiHeart />);
    const footer = screen.getByRole("heading", { name: "Coração" }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: /Repetir/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pausar animação" })).toHaveAttribute("aria-pressed", "false");
  });

  it("Pular a introdução termina a introdução e leva o foco ao título", async () => {
    stubMotion(false);
    render(<AsciiHeart />);
    await userEvent.click(screen.getByRole("button", { name: "Pular a introdução" }));
    const title = screen.getByRole("heading", { name: "Coração" });
    expect(title).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Pular a introdução" })).not.toBeInTheDocument();
  });

  it("Repetir mantém o foco no botão e tira a pausa", async () => {
    stubMotion(false);
    render(<AsciiHeart />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Pausar animação" }));
    expect(screen.getByRole("button", { name: "Pausar animação" })).toHaveAttribute("aria-pressed", "true");
    const replay = screen.getByRole("button", { name: /Repetir/ });
    await user.click(replay);
    expect(replay).toHaveFocus();
    expect(screen.getByRole("button", { name: "Pausar animação" })).toHaveAttribute("aria-pressed", "false");
  });
});
