import { describe, expect, it } from "vitest";
import { createGlyphSheet } from "@/lib/glyph-sheet";

const WIDTH = 40;
const BLACK = 0xff000000;

/** Um contexto em que todo caractere é um único pixel, com o alfa pedido, no canto onde foi escrito. */
const contextWith = (alpha: number) => {
  const dots: [number, number][] = [];
  return {
    canvas: { width: 0, height: 0 },
    font: "",
    textBaseline: "",
    fillStyle: "",
    fillText: (_: string, x: number, y: number) => dots.push([Math.floor(x), y]),
    getImageData: (_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (const [x, y] of dots) data[(y * w + x) * 4 + 3] = alpha;
      return { data };
    },
  } as unknown as CanvasRenderingContext2D;
};

const setup = (alpha: number) => {
  const pixels = new Uint32Array(WIDTH * 30).fill(BLACK);
  return { pixels, sheet: createGlyphSheet(contextWith(alpha), "8px mono", 8, pixels, WIDTH) };
};

const rgba = (pixel: number) => [pixel & 255, (pixel >> 8) & 255, (pixel >> 16) & 255, pixel >>> 24];
const HASH = "#".charCodeAt(0);

describe("createGlyphSheet", () => {
  it("pinta o caractere na cor e no lugar pedidos, e mais nada", () => {
    const { pixels, sheet } = setup(255);
    sheet.stamp(HASH, 10, 5, 200, 100, 50);
    expect(rgba(pixels[5 * WIDTH + 10])).toEqual([200, 100, 50, 255]);
    expect(pixels.filter((pixel) => pixel !== BLACK)).toHaveLength(1);
  });

  it("no contorno suavizado, mistura a cor com o que está embaixo", () => {
    const { pixels, sheet } = setup(128);
    sheet.stamp(HASH, 10, 5, 200, 100, 50);
    const [r, g, b, a] = rgba(pixels[5 * WIDTH + 10]);
    expect(Math.abs(r - 100)).toBeLessThanOrEqual(1);
    expect(Math.abs(g - 50)).toBeLessThanOrEqual(1);
    expect(Math.abs(b - 25)).toBeLessThanOrEqual(1);
    expect(a).toBe(255);
  });

  it("empurrado para fora da imagem, o caractere some em vez de dar a volta na linha", () => {
    const { pixels, sheet } = setup(255);
    for (const [x, y] of [[-3, 5], [WIDTH - 1, 5], [10, -4], [10, 29]]) sheet.stamp(HASH, x, y, 255, 255, 255);
    expect(pixels.every((pixel) => pixel === BLACK)).toBe(true);
  });
});
