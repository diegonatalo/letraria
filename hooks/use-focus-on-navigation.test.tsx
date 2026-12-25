import { render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// O hook lembra se já houve uma tela nesta visita: cada teste carrega o módulo do zero.
let useFocusOnNavigation: (typeof import("@/hooks/use-focus-on-navigation"))["useFocusOnNavigation"];

/** O endereço que o navegador carregou, antes das trocas de tela dentro do app. */
const loadedAt = (path: string) =>
  vi.stubGlobal("performance", { getEntriesByType: () => [{ name: new URL(path, window.location.origin).href }] });

const Screen = ({ name, panel = false }: { name: string; panel?: boolean }) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useFocusOnNavigation(titleRef);
  return (
    <main>
      {panel && <button autoFocus>Fechar</button>}
      <h1 ref={titleRef} tabIndex={-1}>
        {name}
      </h1>
    </main>
  );
};

beforeEach(async () => {
  vi.resetModules();
  ({ useFocusOnNavigation } = await import("@/hooks/use-focus-on-navigation"));
  window.history.replaceState(null, "", "/app/girassois");
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("useFocusOnNavigation", () => {
  it("na primeira carga da página não mexe no foco", () => {
    loadedAt("/app/girassois");
    render(<Screen name="Os Girassóis" />);
    expect(document.body).toHaveFocus();
  });

  it("chegando por um link de outra tela, foca o título", () => {
    loadedAt("/app");
    render(<Screen name="Os Girassóis" />);
    expect(screen.getByRole("heading", { name: "Os Girassóis" })).toHaveFocus();
  });

  it("voltando à obra em que a visita começou, também foca o título", () => {
    loadedAt("/app/girassois");
    const { unmount } = render(<Screen name="Os Girassóis" />);
    unmount();
    render(<Screen name="Os Girassóis" />);
    expect(screen.getByRole("heading", { name: "Os Girassóis" })).toHaveFocus();
  });

  it("não tira o foco de algo que já está na tela", () => {
    loadedAt("/app");
    render(<Screen name="Os Girassóis" panel />);
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
  });
});
