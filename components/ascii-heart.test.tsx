import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiHeart } from "@/components/ascii-heart";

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
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => fakeContext() as unknown as CanvasRenderingContext2D,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("com movimento reduzido, o rodapé aparece de cara e um clique no coração não o esconde", async () => {
    stubMotion(true);
    render(<AsciiHeart />);
    const footer = screen.getByRole("heading", { name: "Coração" }).closest("footer")!;
    expect(footer).not.toHaveAttribute("inert");
    // Não há o que repetir: o coração já é um quadro parado.
    expect(screen.queryByRole("button", { name: /Repetir/, hidden: true })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("img", { name: /coração desenhado/ }));
    expect(footer).not.toHaveAttribute("inert");
    expect(footer).toHaveClass("opacity-100");
  });

  it("com animação, o rodapé fica inerte até o desenho terminar e tem o botão Repetir", () => {
    stubMotion(false);
    render(<AsciiHeart />);
    const footer = screen.getByRole("heading", { name: "Coração", hidden: true }).closest("footer")!;
    expect(footer).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: /Repetir/, hidden: true })).toBeInTheDocument();
  });
});
