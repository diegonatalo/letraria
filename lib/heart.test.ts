import { describe, expect, it } from "vitest";
import { insideHeart } from "@/lib/heart";

describe("insideHeart", () => {
  it("o centro fica dentro e os cantos ficam fora", () => {
    expect(insideHeart(0, 0)).toBe(true);
    expect(insideHeart(1.2, 1.3)).toBe(false);
    expect(insideHeart(-1.2, -1.05)).toBe(false);
  });

  it("tem a reentrância no alto e a ponta embaixo", () => {
    expect(insideHeart(0, 1.05)).toBe(false); // reentrância entre os dois lóbulos
    expect(insideHeart(0.6, 1.05)).toBe(true); // lóbulo direito
    expect(insideHeart(0, -0.95)).toBe(true); // ponta
    expect(insideHeart(0, -1.05)).toBe(false);
  });

  it("é simétrico", () => {
    for (const [x, y] of [[0.3, 0.4], [0.9, 0.2], [1.1, 0.9]]) expect(insideHeart(-x, y)).toBe(insideHeart(x, y));
  });
});
