import { describe, expect, it } from "vitest";
import { artGrid } from "@/lib/art-grid";

// Da mais larga à mais estreita entre as obras da galeria, e uma quadrada.
const ASPECTS = [1.6, 1.263, 1, 0.785, 0.671];

const SCREENS = [
  { width: 1440, height: 800 },
  { width: 768, height: 900 },
  { width: 390, height: 700 },
  { width: 320, height: 480 },
];

describe.each([
  ["Consolas", 0.55],
  ["Courier New", 0.6],
])("artGrid com a %s", (_, glyphRatio) => {
  it.each(ASPECTS)("uma obra de proporção %d não sai esticada e cabe na tela", (aspect) => {
    for (const { width, height } of SCREENS) {
      const grid = artGrid({ width, height, aspect, glyphRatio });
      expect((grid.cols * grid.cw) / (grid.rows * grid.ch)).toBeCloseTo(aspect, 6);
      expect(grid.rows).toBeLessThanOrEqual(130);
      expect(grid.totalCols * grid.cw).toBeLessThanOrEqual(width + 0.001);
      expect(grid.totalRows * grid.ch).toBeLessThanOrEqual(height + 0.001);
      // A célula continua do tamanho do glifo: o ajuste da altura é imperceptível.
      expect(Math.abs(grid.ch / grid.fontPx - 1)).toBeLessThan(0.03);
    }
  });
});
