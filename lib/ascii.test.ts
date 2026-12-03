import { describe, expect, it, vi } from "vitest";
import { IMAGE_FAILED, RAMP, charFor, clamp, drawImageFailed } from "@/lib/ascii";

describe("clamp", () => {
  it("limita o valor ao intervalo", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(42, 0, 10)).toBe(10);
  });
});

describe("charFor", () => {
  it("brilho zero usa o caractere mais apagado e brilho máximo o mais forte", () => {
    expect(charFor(0)).toBe(RAMP[0]);
    expect(charFor(1)).toBe(RAMP[RAMP.length - 1]);
  });

  it("não sai da rampa com brilho fora de 0–1", () => {
    expect(charFor(-5)).toBe(RAMP[0]);
    expect(charFor(7)).toBe(RAMP[RAMP.length - 1]);
  });

  it("caracteres mais fortes vêm com brilho maior", () => {
    const indices = [0, 0.25, 0.5, 0.75, 1].map((lum) => RAMP.indexOf(charFor(lum)));
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
  });
});

describe("drawImageFailed", () => {
  it("pinta o fundo e escreve o aviso centralizado", () => {
    const ctx = { fillRect: vi.fn(), fillText: vi.fn() } as unknown as CanvasRenderingContext2D;
    drawImageFailed(ctx, 200, 100, "monospace", "#000");
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 200, 100);
    expect(ctx.fillText).toHaveBeenCalledWith(IMAGE_FAILED, 100, 50);
    // Volta o alinhamento padrão para quem desenhar depois.
    expect(ctx.textAlign).toBe("start");
  });
});
