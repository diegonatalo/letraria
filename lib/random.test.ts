import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";

describe("mulberry32", () => {
  it("gera sempre a mesma sequência para a mesma semente", () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });

  it("sementes diferentes dão sequências diferentes", () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it("devolve valores em [0, 1)", () => {
    const rnd = mulberry32(123);
    for (let i = 0; i < 1000; i++) {
      const v = rnd();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
