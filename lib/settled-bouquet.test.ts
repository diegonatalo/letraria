import { describe, expect, it } from "vitest";
import { swayTerm } from "@/lib/animation";
import { sampleGap } from "@/lib/density";
import { type BouquetOf, buildBouquet, type Engine, PointBuffer, poseFlower, poseStatics } from "@/lib/lily";
import { buildMixed, poseMixed } from "@/lib/mixed";
import { settleBouquet } from "@/lib/settled-bouquet";

const SCALE = 295; // px por unidade do modelo num celular
const CELL = { w: 2.2 / SCALE, h: 4 / SCALE };

/** A profundidade do ponto que aparece em cada letra. */
const nearest = ({ n, x, y, z }: PointBuffer) => {
  const cells = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    const key = `${Math.floor(x[i] / CELL.w)},${Math.floor(y[i] / CELL.h)}`;
    if (z[i] > (cells.get(key) ?? -Infinity)) cells.set(key, z[i]);
  }
  return cells;
};

const check = <F extends { delay: number; sid: number }>(bq: BouquetOf<F>, pose: Engine<F>["poseFlower"]) => {
  const settled = settleBouquet(bq, pose, CELL);
  expect(settled.points.n).toBeLessThan(bq.capacity * 0.7);

  for (const t of [7, 9.3, 12.1, 30]) {
    const terms = Float32Array.from({ length: bq.stems }, (_, i) => swayTerm(t, i * 2.4));
    const exact = new PointBuffer(bq.capacity);
    poseStatics(bq.statics, 1, terms, 1, exact);
    for (const f of bq.flowers) pose(f, 1, 1, terms[f.sid], 1, exact);
    settled.pose(terms);

    const expected = nearest(exact);
    const actual = nearest(settled.points);
    let wrong = 0;
    for (const [key, z] of expected) if (Math.abs((actual.get(key) ?? -Infinity) - z) > 0.01) wrong++;
    expect(wrong / expected.size).toBeLessThan(0.01);
  }
};

describe("settleBouquet", () => {
  it("lírios: com menos pontos, as letras são as mesmas de montar cada flor de novo", () => {
    check(buildBouquet(sampleGap(2.2, SCALE)), poseFlower);
  });

  it("buquê de flores: com menos pontos, as letras são as mesmas de montar cada flor de novo", () => {
    check(buildMixed(sampleGap(2.2, SCALE)), poseMixed);
  });
});
