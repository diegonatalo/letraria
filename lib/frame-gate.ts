/** Motivos para segurar um loop de animação: aba oculta, fora da tela ou pausado pela pessoa. */
export type PauseReason = "hidden" | "offscreen" | "paused";

export type FrameGate = {
  /** true quando nenhum motivo segura o loop. */
  readonly running: boolean;
  /** Liga ou desliga um motivo; `now` em ms (ex.: performance.now()). */
  set(reason: PauseReason, paused: boolean, now: number): void;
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
