/**
 * As flores e folhas são nuvens de pontos sorteados numa grade fina. Numa tela pequena cabem vários
 * pontos da mesma pétala em cada letra, e só um aparece: o resto é trabalho jogado fora a cada quadro.
 */

/** Maior distância entre pontos vizinhos, em larguras de letra, que ainda não abre buracos. */
const GAP_IN_CELLS = 0.8;

/** Distância que os pontos podem ter, em unidades do modelo, numa tela com `scale` px por unidade. */
export const sampleGap = (cellWidth: number, scale: number) => (GAP_IN_CELLS * cellWidth) / scale;

/**
 * A nuvem montada com a distância `gap` ainda serve para uma tela que pede `needed`? Montar de novo é
 * caro, e arrastar a borda da janela muda o tamanho a cada quadro: uma diferença pequena passa.
 */
export const gapFits = (gap: number, needed: number) => gap <= needed * 1.05 && gap >= needed * 0.75;

/** Passo ao percorrer uma grade de espaçamento `spacing` para os pontos ficarem a `gap` um do outro (1 = todos). */
export const sampleStep = (gap: number, spacing: number) => Math.max(1, gap / spacing);

/** Fica só a primeira linha de cada trecho de `step` linhas da grade. */
export const keepsSample = (i: number, step: number) => i === 0 || Math.floor(i / step) !== Math.floor((i - 1) / step);
