import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AboutSheet } from "@/components/about-sheet";

const ABOUT = ["Pintada no asilo de Saint-Rémy.", "O céu em movimento.", "Ele a achava um fracasso."];

// Um botão abre o painel, como na página da obra; outro fica fora dele para conferir a armadilha do foco.
const Harness = ({ source = "https://commons.wikimedia.org/x" }: { source?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Sobre a obra</button>
      <button>Fora do painel</button>
      <AboutSheet
        open={open}
        title="A Noite Estrelada"
        credit="Van Gogh, 1889"
        about={ABOUT}
        source={source}
        onClose={() => setOpen(false)}
      />
    </>
  );
};

const open = async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByRole("button", { name: "Sobre a obra" }));
  return user;
};

describe("AboutSheet", () => {
  it("fechado, o texto já está no HTML do servidor, escondido", () => {
    const html = renderToString(<Harness />);
    for (const text of ABOUT) expect(html).toContain(`<p>${text}</p>`);
    render(<Harness />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(ABOUT[0])).not.toBeVisible();
    expect(document.body).toHaveFocus();
  });

  it("abre com o foco no botão Fechar e mostra as seções", async () => {
    await open();
    const dialog = screen.getByRole("dialog", { name: "Sobre A Noite Estrelada" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    expect(screen.getByRole("heading", { name: /O contexto/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Curiosidade/ })).toBeInTheDocument();
  });

  it("o Tab circula dentro do painel, nos dois sentidos", async () => {
    const user = await open();
    const close = screen.getByRole("button", { name: "Fechar" });
    const link = screen.getByRole("link", { name: "arquivo na Wikimedia Commons" });

    await user.tab();
    expect(link).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(link).toHaveFocus();
  });

  it("Esc fecha e devolve o foco ao botão que abriu", async () => {
    const user = await open();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sobre a obra" })).toHaveFocus();
  });

  it("o botão Fechar fecha e devolve o foco", async () => {
    const user = await open();
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sobre a obra" })).toHaveFocus();
  });

  it("clicar fora fecha; clicar dentro não", async () => {
    const user = await open();
    const dialog = screen.getByRole("dialog");
    await user.click(screen.getByText("O céu em movimento."));
    expect(dialog).toBeInTheDocument();
    await user.click(dialog.parentElement!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
