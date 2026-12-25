import { clamp } from "@/lib/ascii";

const MAX_ROWS = 130; // limita a grade em obras verticais

/** Espessura da moldura em células (elas são mais estreitas que altas). */
export const FRAME_X = 5;
export const FRAME_Y = 3;

type Input = {
  /** Área disponível, em px. */
  width: number;
  height: number;
  /** Largura / altura da pintura. */
  aspect: number;
  /** Largura / altura do glifo na fonte em uso: 0,55 na Consolas e 0,6 na Courier New. */
  glyphRatio: number;
};

/**
 * Grade da pintura com a moldura em volta, no maior tamanho que cabe na área. As linhas são um número
 * inteiro, então a altura da célula se ajusta (no máximo uns 3%) para a pintura manter a proporção exata.
 */
export const artGrid = ({ width, height, aspect, glyphRatio }: Input) => {
  const maxCols = clamp(Math.floor(width / 6), 70, 230) - 2 * FRAME_X;
  const cols = Math.min(maxCols, Math.floor((MAX_ROWS * aspect) / glyphRatio));
  const exactRows = (cols * glyphRatio) / aspect;
  const rows = Math.round(exactRows);
  const stretch = exactRows / rows;
  const totalCols = cols + 2 * FRAME_X;
  const totalRows = rows + 2 * FRAME_Y;
  const fontPx = Math.min(width / (totalCols * glyphRatio), height / (totalRows * stretch));
  return { cols, rows, totalCols, totalRows, fontPx, cw: fontPx * glyphRatio, ch: fontPx * stretch };
};
