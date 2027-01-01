import { type BouquetOf, type Engine, PointBuffer, poseStatics } from "./lily";

/** `swayTerm` vai de -1,5 a 1,5. */
const SPAN = 1.5;

const FIELDS = ["x", "y", "z", "lum"] as const;
const FIXED = ["amp", "ph", "rate", "r", "g", "b", "ch"] as const;

/** Por ponto, a parábola de cada campo: três coeficientes. */
const STRIDE = FIELDS.length * 3;

/** Quanto um ponto pode estar atrás do vizinho da mesma planta e ainda contar como visível (unidades do modelo). */
const DEPTH = 0.02;

/** Tamanho de uma letra, em unidades do modelo. */
export type Cell = { w: number; h: number };

export type Settled = {
  /** Os pontos que podem aparecer, na última pose. */
  points: PointBuffer;
  /** Balança o buquê: `terms` tem o balanço de cada talo. */
  pose: (terms: Float32Array) => void;
};

/**
 * O buquê pronto só balança: as pétalas não mudam mais de forma, e a posição de cada ponto depende
 * só do balanço do talo. Em vez de montar as flores a cada quadro, monta três vezes (balanço mínimo,
 * parado e máximo) e daí em diante passa uma parábola pelos três, com erro bem menor que um pixel.
 * Saem também os pontos que ficam atrás da própria planta nos três: nunca aparecem.
 */
export const settleBouquet = <F extends { delay: number; sid: number }>(bq: BouquetOf<F>, poseFlower: Engine<F>["poseFlower"], cell: Cell): Settled => {
  const sids = new Uint8Array(bq.capacity);
  const snapshot = (term: number) => {
    const out = new PointBuffer(bq.capacity);
    poseStatics(bq.statics, 1, new Float32Array(bq.stems).fill(term), 1, out);
    for (const f of bq.flowers) {
      const from = out.n;
      poseFlower(f, 1, 1, term, 1, out);
      sids.fill(f.sid, from, out.n);
    }
    return out;
  };
  sids.set(bq.statics.sid);
  const mid = snapshot(0);
  const low = snapshot(-SPAN);
  const high = snapshot(SPAN);

  const visible = new Uint8Array(mid.n);
  for (const view of [low, mid, high]) markVisible(view, sids, bq.stems, cell, visible);
  const kept = new Int32Array(visible.reduce((n, seen) => n + seen, 0));
  for (let i = 0, j = 0; i < mid.n; i++) if (visible[i]) kept[j++] = i;

  const points = new PointBuffer(kept.length);
  points.n = kept.length;
  for (const field of FIXED) kept.forEach((i, j) => (points[field][j] = mid[field][i]));
  const co = new Float32Array(points.n * STRIDE);
  FIELDS.forEach((field, f) => {
    const a = low[field];
    const b = mid[field];
    const c = high[field];
    kept.forEach((i, j) => {
      const k = j * STRIDE + f * 3;
      co[k] = b[i];
      co[k + 1] = (c[i] - a[i]) / 2;
      co[k + 2] = (c[i] + a[i]) / 2 - b[i];
    });
  });

  const stem = kept.map((i) => sids[i]);
  const { x, y, z, lum } = points;
  const pose = (terms: Float32Array) => {
    for (let i = 0, k = 0; i < stem.length; i++, k += STRIDE) {
      const w = terms[stem[i]] / SPAN;
      x[i] = co[k] + w * (co[k + 1] + w * co[k + 2]);
      y[i] = co[k + 3] + w * (co[k + 4] + w * co[k + 5]);
      z[i] = co[k + 6] + w * (co[k + 7] + w * co[k + 8]);
      lum[i] = co[k + 9] + w * (co[k + 10] + w * co[k + 11]);
    }
  };
  return { points, pose };
};

/**
 * Marca os pontos mais próximos do espectador em cada letra, planta por planta: uma planta não
 * esconde a outra, porque cada uma balança do seu jeito.
 */
const markVisible = ({ n, x, y, z }: PointBuffer, sids: Uint8Array, stems: number, cell: Cell, visible: Uint8Array) => {
  let [xmin, xmax, ymin, ymax] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    xmin = Math.min(xmin, x[i]);
    xmax = Math.max(xmax, x[i]);
    ymin = Math.min(ymin, y[i]);
    ymax = Math.max(ymax, y[i]);
  }
  const cols = Math.floor((xmax - xmin) / cell.w) + 1;
  const rows = Math.floor((ymax - ymin) / cell.h) + 1;
  const nearest = new Float32Array(cols * rows * stems).fill(-Infinity);
  const at = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const c = Math.floor((x[i] - xmin) / cell.w);
    const r = Math.floor((y[i] - ymin) / cell.h);
    const k = (at[i] = (sids[i] * rows + r) * cols + c);
    if (z[i] > nearest[k]) nearest[k] = z[i];
  }
  for (let i = 0; i < n; i++) if (z[i] >= nearest[at[i]] - DEPTH) visible[i] = 1;
};
