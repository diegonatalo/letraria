/** Motivos para segurar um loop de animação: aba oculta, fora da tela ou pausado pela pessoa. */
export type PauseReason = "hidden" | "offscreen" | "paused";

export type FrameGate = {
  /** true quando nenhum motivo segura o loop. */
  readonly running: boolean;
  /** Liga ou desliga um motivo; `now` em ms (ex.: performance.now()). */
  set(reason: PauseReason, paused: boolean, now: number): void;
};

/**
 * Quando o relógio da animação começou, ao montar o desenho (tudo em ms). Na primeira vez, agora. Com
 * cacheComponents, voltar a uma tela escondida (React Activity) monta o desenho de novo: o relógio já
 * tem início (`start` diferente de 0) e segue de onde estava. Com a pausa ligada nada se mexe, então o
 * desenho já nasce no quadro final (1 ms depois do fim), senão ficaria preso na introdução.
 */
export const openingStart = (start: number, now: number, end: number, paused: boolean) => {
  const from = start || now;
  return paused ? Math.min(from, now - end - 1) : from;
};

/**
 * Junta os motivos de pausa de um loop de animação (aba oculta, canvas fora da tela, botão Pausar).
 * `onChange` só é chamado quando o loop para ou volta; ao voltar recebe quanto tempo
 * ficou parado, para o relógio da animação seguir de onde estava.
 */
export const createFrameGate = (onChange: (running: boolean, pausedMs: number) => void): FrameGate => {
  const reasons = new Set<PauseReason>();
  let pausedAt = 0;
  return {
    get running() {
      return reasons.size === 0;
    },
    set(reason, paused, now) {
      const was = reasons.size === 0;
      if (paused) reasons.add(reason);
      else reasons.delete(reason);
      const is = reasons.size === 0;
      if (was && !is) {
        pausedAt = now;
        onChange(false, 0);
      } else if (!was && is) onChange(true, now - pausedAt);
    },
  };
};
