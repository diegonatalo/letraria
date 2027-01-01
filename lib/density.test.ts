import { describe, expect, it } from "vitest";
import { gapFits, keepsSample, sampleGap, sampleStep } from "@/lib/density";
import { buildBouquet } from "@/lib/lily";
import { buildMixed } from "@/lib/mixed";

const kept = (n: number, step: number) => Array.from({ length: n }, (_, i) => i).filter((i) => keepsSample(i, step));

describe("keepsSample", () => {
  it("com passo 1 fica tudo; com passo 2, uma linha sim e outra não", () => {
    expect(kept(5, 1)).toEqual([0, 1, 2, 3, 4]);
    expect(kept(6, 2)).toEqual([0, 2, 4]);
  });

  it("com passo quebrado, nunca pula mais que o passo arredondado para cima", () => {
    const rows = kept(60, 1.6);
    rows.slice(1).forEach((row, i) => expect(row - rows[i]).toBeLessThanOrEqual(2));
    expect(rows.length).toBeCloseTo(60 / 1.6, -1);
  });
});

describe("sampleGap e sampleStep", () => {
  it("quanto menor o desenho na tela, mais longe os pontos podem ficar", () => {
    expect(sampleGap(2.2, 300)).toBeGreaterThan(sampleGap(2.2, 600));
  });

  it("nunca pede mais pontos do que a nuvem tem", () => {
    expect(sampleStep(0, 0.004)).toBe(1);
    expect(sampleStep(0.008, 0.004)).toBe(2);
  });
});

describe("gapFits", () => {
  it("a nuvem serve para telas de tamanho parecido, sem ser montada de novo", () => {
    expect(gapFits(0.006, 0.006)).toBe(true);
    expect(gapFits(0.006, 0.0065)).toBe(true);
  });

  it("monta de novo quando abriria buracos ou teria pontos demais", () => {
    expect(gapFits(0.006, 0.004)).toBe(false);
    expect(gapFits(0.003, 0.006)).toBe(false);
    expect(gapFits(0, 0.006)).toBe(false);
  });
});

describe.each([
  ["lírios", buildBouquet],
  ["buquê de flores", buildMixed],
])("nuvem de %s numa tela de celular", (_, build: (gap?: number) => ReturnType<typeof buildBouquet> | ReturnType<typeof buildMixed>) => {
  it("tem bem menos pontos e o mesmo arranjo", () => {
    const full = build();
    const small = build(sampleGap(2.2, 295));
    expect(small.capacity).toBeLessThan(full.capacity * 0.6);
    expect(small.flowers.map((f) => f.delay)).toEqual(full.flowers.map((f) => f.delay));
    for (const side of ["xmin", "xmax", "ymin", "ymax"] as const) expect(small.bounds[side]).toBeCloseTo(full.bounds[side], 1);
  });
});
