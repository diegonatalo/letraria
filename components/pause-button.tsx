"use client";

import { motionPause, useMotionPaused } from "@/hooks/use-motion-paused";

const ICON = "h-4 w-4 fill-current";

type Props = {
  className?: string;
  /** Mostra a palavra "Pausar" ao lado do ícone. */
  text?: boolean;
};

/**
 * Botão "Pausar animação" (`aria-pressed`): para o movimento em loop da página e de todo o site
 * na visita (ver `useMotionPaused`). O nome não muda; o estado vem do `aria-pressed` e do ícone.
 */
export const PauseButton = ({ className = "", text = false }: Props) => {
  const paused = useMotionPaused();
  return (
    <button
      type="button"
      aria-pressed={paused}
      aria-label="Pausar animação"
      title="Pausar animação"
      onClick={() => motionPause.set(!paused)}
      className={className}
    >
      <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
        {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
      </svg>
      {text && <span>Pausar</span>}
    </button>
  );
};
