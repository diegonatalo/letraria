"use client";

type Props = {
  onSkip: () => void;
  /** Fora do Tab, ex.: com o painel "Sobre a obra" aberto por cima. */
  inert?: boolean;
};

/**
 * "Pular a introdução": escondido até receber o foco (como o "Pular para o conteúdo"), aparece no
 * topo da obra durante a introdução. Leva direto ao quadro final; quem chama move o foco ao título.
 */
export const SkipIntroButton = ({ onSkip, inert }: Props) => (
  <button
    type="button"
    inert={inert}
    onClick={onSkip}
    className="sr-only focus:not-sr-only focus:absolute focus:left-1/2 focus:top-3 focus:z-20 focus:-translate-x-1/2 focus:rounded-full focus:border focus:border-gold/60 focus:bg-black/80 focus:px-4 focus:py-1.5 focus:font-mono focus:text-xs focus:text-gold-light"
  >
    Pular a introdução
  </button>
);
