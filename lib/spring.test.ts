import { describe, expect, it } from "vitest";
import { relaxSprings, springStep } from "@/lib/spring";

/** Solta uma letra a 40 px do lugar e diz onde ela está depois de `seconds`, numa tela de `hz`. */
const release = (hz: number, seconds: number) => {
  const [dispX, dispY, velX, velY] = Array.from({ length: 4 }, () => new Float32Array(1));
  dispX[0] = 40;
  let moving = true;
  for (let frame = 1; frame <= seconds * hz; frame++) {
    moving = relaxSprings(dispX, dispY, velX, velY, springStep(frame / hz, (frame - 1) / hz));
  }
  return { x: dispX[0], moving };
};

describe("mola das letras", () => {
  it("volta no mesmo tempo em qualquer tela", () => {
    const reference = release(60, 0.2).x;
    for (const hz of [30, 120, 240]) expect(Math.abs(release(hz, 0.2).x - reference)).toBeLessThan(4);
  });

  it("para quando a letra chega ao lugar", () => {
    expect(release(60, 0.2).moving).toBe(true);
    expect(release(60, 3)).toEqual({ x: 0, moving: false });
  });

  it("não dispara depois de uma parada longa nem anda para trás ao repetir", () => {
    expect(springStep(100, 1)).toBeCloseTo(1 / 30);
    expect(springStep(0, 8)).toBe(0);
  });
});
