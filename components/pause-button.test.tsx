import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { PauseButton } from "@/components/pause-button";
import { motionPause } from "@/hooks/use-motion-paused";

afterEach(() => motionPause.set(false));

describe("PauseButton", () => {
  it("alterna a pausa com aria-pressed e o nome fixo", async () => {
    render(<PauseButton />);
    const button = screen.getByRole("button", { name: "Pausar animação" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(motionPause.get()).toBe(true);
    await userEvent.click(button);
    expect(motionPause.get()).toBe(false);
  });

  it("com texto, o nome continua sendo Pausar animação e contém o texto visível", () => {
    render(<PauseButton text />);
    expect(screen.getByRole("button", { name: "Pausar animação" })).toHaveTextContent("Pausar");
  });
});
