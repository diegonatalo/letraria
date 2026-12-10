import { useSyncExternalStore } from "react";

/**
 * "Pausar animação", valendo para o site inteiro durante a visita: pausou numa obra, as outras, a
 * galeria e a landing também ficam paradas até a pessoa continuar (ou recarregar a página).
 * Fica só na memória, sem `localStorage`. As animações em CSS (brilho do logotipo, coração da
 * galeria) param pelo atributo `data-motion="paused"` no `<html>`; os canvas leem o estado.
 */
let paused = false;
const listeners = new Set<() => void>();

export const motionPause = {
  get: () => paused,
  set(next: boolean) {
    if (next === paused) return;
    paused = next;
    if (typeof document !== "undefined") {
      if (next) document.documentElement.dataset.motion = "paused";
      else delete document.documentElement.dataset.motion;
    }
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Se as animações estão pausadas pela pessoa (no servidor, nunca). */
export const useMotionPaused = () => useSyncExternalStore(motionPause.subscribe, motionPause.get, () => false);
