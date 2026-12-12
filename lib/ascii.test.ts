import { describe, expect, it, vi } from "vitest";
import { BG_SHADE, IMAGE_FAILED, RAMP, charFor, clamp, drawImageFailed, glyphBoost } from "@/lib/ascii";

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

describe("charFor nos limites de cada faixa", () => {
  it("divide o brilho em faixas iguais, uma por caractere", () => {
    const n = RAMP.length;
    for (let i = 0; i < n; i++) {
      expect(charFor(i / n)).toBe(RAMP[i]);
      expect(charFor((i + 0.999) / n)).toBe(RAMP[i]);
    }
  });
});

describe("glyphBoost", () => {
  it("leva o canal mais forte de uma cor escura até 215", () => {
    expect(glyphBoost(100, 50, 20) * 100).toBeCloseTo(215);
  });

  it("não escurece cores já claras", () => {
    expect(glyphBoost(250, 240, 230)).toBe(1);
    expect(glyphBoost(255, 255, 255)).toBe(1);
  });

  it("aviva no máximo 2.2 vezes, mesmo no preto", () => {
    expect(glyphBoost(10, 5, 0)).toBe(2.2);
    expect(glyphBoost(0, 0, 0)).toBe(2.2);
  });
});

describe("BG_SHADE", () => {
  it("escurece o fundo sem apagá-lo", () => {
    expect(BG_SHADE).toBeGreaterThan(0);
    expect(BG_SHADE).toBeLessThan(1);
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
