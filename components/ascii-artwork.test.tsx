import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AsciiArtwork } from "@/components/ascii-artwork";

// O jsdom não baixa imagens: este Image guarda cada instância para o teste disparar o erro.
class FakeImage {
  static made: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    FakeImage.made.push(this);
  }
}

const last = () => FakeImage.made[FakeImage.made.length - 1];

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
  });
});
