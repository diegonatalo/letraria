/** Do mais apagado ao mais forte: o brilho de cada trecho da pintura escolhe o caractere. */
export const RAMP = ".,:;-=+*xo#%&@";

export const FONT = 'Consolas, "Cascadia Mono", "Courier New", monospace';

/** Margem do IntersectionObserver: as imagens começam a baixar quando o quadro está a essa distância da tela. */
export const NEAR_SCREEN = "300px";

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Aviso desenhado no lugar da pintura quando a imagem não carrega. */
export const IMAGE_FAILED = "imagem indisponível";

/** Pinta o fundo e o aviso de imagem indisponível no meio de uma área W×H (em px de CSS). */
export const drawImageFailed = (ctx: CanvasRenderingContext2D, W: number, H: number, family: string, background: string) => {
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);
  ctx.font = `${clamp(Math.round(W / 22), 10, 14)}px ${family}`;
  ctx.fillStyle = "#94a3b8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(IMAGE_FAILED, W / 2, H / 2);
  ctx.textAlign = "start";
};

/** Brilho (0..1) -> caractere da rampa. */
export const charFor = (lum: number) => RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.floor(lum * RAMP.length)))];

/** Fator que escurece a cor da pintura no fundo de cada célula (o glifo vai por cima, no tom avivado). */
export const BG_SHADE = 0.42;

/**
 * Multiplicador que aviva a cor do glifo: leva o canal mais forte para perto de 215,
 * sem escurecer cores já claras (mínimo 1) nem estourar as muito escuras (máximo 2.2).
 */
export const glyphBoost = (r: number, g: number, b: number) => clamp(215 / Math.max(r, g, b, 1), 1, 2.2);
