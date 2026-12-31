import { clamp } from "@/lib/ascii";

/** Depois de uma parada longa (aba oculta), a mola anda no máximo isto, em segundos, para não disparar. */
const MAX_STEP = 1 / 30;

/** Segundos que a mola anda neste quadro: o tempo de verdade desde o anterior, para a tela de 120 Hz não correr em dobro. */
export const springStep = (t: number, last: number): number => clamp(t - last, 0, MAX_STEP);

/** Leva cada caractere empurrado de volta ao lugar; diz se algum ainda se move. */
export const relaxSprings = (dispX: Float32Array, dispY: Float32Array, velX: Float32Array, velY: Float32Array, dt: number): boolean => {
  let moving = false;
  for (let k = 0; k < dispX.length; k++) {
    if (dispX[k] === 0 && dispY[k] === 0 && velX[k] === 0 && velY[k] === 0) continue;
    velX[k] += (-130 * dispX[k] - 12 * velX[k]) * dt;
    velY[k] += (-130 * dispY[k] - 12 * velY[k]) * dt;
    dispX[k] += velX[k] * dt;
    dispY[k] += velY[k] * dt;
    if (Math.abs(dispX[k]) < 0.02 && Math.abs(dispY[k]) < 0.02 && Math.abs(velX[k]) < 0.05 && Math.abs(velY[k]) < 0.05) {
      dispX[k] = dispY[k] = velX[k] = velY[k] = 0;
    } else moving = true;
  }
  return moving;
};
