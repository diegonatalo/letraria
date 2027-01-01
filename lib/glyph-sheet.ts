import { RAMP } from "./ascii";

/** Os caracteres dos buquês: a rampa de brilho e os traços dos talos. */
export const GLYPHS = [...new Set(`${RAMP}-|/\\`)];

/** O navegador posiciona o texto em quartos de pixel na horizontal e em pixels inteiros na vertical. */
const PHASES = 4;
/** O contorno suavizado do texto é mais cheio nas cores claras, em oito níveis. */
const TONES = 8;

/** Alfa cheio num pixel RGBA lido como inteiro. */
const OPAQUE = 0xff000000 | 0;

/** O pedaço de um contexto 2D que a folha usa. */
type SheetContext = Pick<CanvasRenderingContext2D, "canvas" | "font" | "textBaseline" | "fillStyle" | "fillText" | "getImageData">;

export type GlyphSheet = {
  /** Pinta um caractere com a cor (0 a 255 por canal) no ponto x, y, em pixels do canvas. */
  stamp: (code: number, x: number, y: number, r: number, g: number, b: number) => void;
};

/**
 * Desenha cada caractere uma vez, num canvas à parte, e guarda os pixels acesos. Daí em diante um
 * caractere é só a mistura de uns dez pixels em `pixels` (RGBA opaco, `width` por linha): com milhares de
 * letras por quadro, sai muito mais barato que um `fillText` para cada uma, com o mesmo resultado.
 */
export const createGlyphSheet = (ctx: SheetContext, font: string, size: number, pixels: Uint32Array, width: number): GlyphSheet => {
  const height = pixels.length / width;
  const pad = 2;
  const slotW = Math.ceil(size) + pad * 2;
  const slotH = Math.ceil(size * 1.4) + pad * 2;
  const sheetW = slotW * PHASES * TONES;
  ctx.canvas.width = sheetW;
  ctx.canvas.height = slotH * GLYPHS.length;
  ctx.font = font;
  ctx.textBaseline = "top";
  for (let tone = 0; tone < TONES; tone++) {
    const v = Math.round((tone * 255) / (TONES - 1));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    GLYPHS.forEach((glyph, row) => {
      for (let phase = 0; phase < PHASES; phase++) ctx.fillText(glyph, (tone * PHASES + phase) * slotW + pad + phase / PHASES, row * slotH + pad);
    });
  }
  const { data } = ctx.getImageData(0, 0, sheetW, slotH * GLYPHS.length);

  // Por caractere, tom e fração de pixel: onde começam e acabam os seus pixels em `offset` e `alpha`.
  const starts = new Int32Array(128 * TONES * PHASES + 1);
  const offset: number[] = [];
  const alpha: number[] = [];
  const rowOf = new Map(GLYPHS.map((glyph, row) => [glyph.charCodeAt(0), row]));
  for (let code = 0; code < 128; code++) {
    const row = rowOf.get(code);
    for (let col = 0; col < TONES * PHASES; col++) {
      if (row !== undefined) {
        for (let y = 0; y < slotH; y++) {
          for (let x = 0; x < slotW; x++) {
            const a = data[((row * slotH + y) * sheetW + col * slotW + x) * 4 + 3];
            if (!a) continue;
            offset.push((y - pad) * width + x - pad);
            alpha.push(a + (a >> 7)); // de 0 a 256, para dividir com um deslocamento
          }
        }
      }
      starts[code * TONES * PHASES + col + 1] = offset.length;
    }
  }
  const offsets = Int32Array.from(offset);
  const alphas = Uint16Array.from(alpha);

  return {
    stamp(code, x, y, r, g, b) {
      const quarter = Math.floor(x * PHASES + 0.5);
      const px = quarter >> 2;
      const py = Math.floor(y + 0.5);
      // Perto da borda o caractere sai inteiro, em vez de dar a volta na linha.
      if (px < pad || py < pad || px + slotW > width || py + slotH > height) return;
      const tone = (0.2126 * r + 0.7152 * g + 0.0722 * b) >> 5;
      const slot = (code * TONES + tone) * PHASES + (quarter & 3);
      const at = py * width + px;
      // Vermelho e azul na mesma conta, verde à parte: a mistura com o que já está no pixel, dois canais por vez.
      const rb = (b << 16) | r;
      const gg = g << 8;
      for (let i = starts[slot], end = starts[slot + 1]; i < end; i++) {
        const k = at + offsets[i];
        const a = alphas[i];
        const under = pixels[k];
        const mixRb = (Math.imul(rb, a) + Math.imul(under & 0xff00ff, 256 - a)) >>> 8;
        const mixG = (Math.imul(gg, a) + Math.imul(under & 0xff00, 256 - a)) >>> 8;
        pixels[k] = OPAQUE | (mixRb & 0xff00ff) | (mixG & 0xff00);
      }
    },
  };
};
