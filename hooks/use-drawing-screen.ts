import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";
import { motionPause } from "@/hooks/use-motion-paused";
import { createFrameGate, openingStart } from "@/lib/frame-gate";

/**
 * Até esta espera (ms), contamos os quadros da tela: num aparelho ocupado um timer curto atrasa
 * várias vezes o tempo pedido, e a animação engasga. Acima dela, um timer deixa o aparelho dormir.
 */
const SHORT_WAIT = 60;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type Options = {
  /** Segundos até o quadro final: a introdução acabou. */
  end: number;
  /** Segundos em que "Repetir" recomeça (a pintura pula o desenho da moldura). */
  replayFrom?: number;
};

type Drawing = {
  /** Área do desenho: fora da tela o relógio para, e uma mudança de tamanho refaz o `layout`. */
  box: Element;
  layout: () => void;
  /**
   * Desenha o instante `t`, em segundos (0 com movimento reduzido, que é um quadro parado).
   * Pode devolver quantos ms esperar até o próximo quadro.
   */
  draw: (t: number) => number | void;
};

/** O que o desenho montado expõe aos botões: o instante atual (parado na pausa) e um quadro avulso. */
type Clock = { now: () => number; redraw: () => void };

/**
 * O relógio das telas de desenho (pintura, coração e buquês): a introdução, a pausa e os botões
 * Pular e Repetir. Cada tela só diz como desenhar; `connect` liga o desenho ao relógio, num efeito.
 */
export const useDrawingScreen = ({ end, replayFrom = 0 }: Options) => {
  const startRef = useRef(0);
  const clockRef = useRef<Clock | null>(null);
  const skippedRef = useRef(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useFocusOnNavigation(titleRef);
  const [finished, setFinished] = useState(false);
  // Com movimento reduzido o desenho já nasce completo: não há introdução para pular nem repetir.
  const reduced = useSyncExternalStore(
    () => () => {},
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

  // Repetir também tira a pausa. O foco continua no botão.
  const replay = useCallback(() => {
    motionPause.set(false);
    skippedRef.current = false;
    startRef.current = performance.now() - replayFrom * 1000;
    setFinished(false);
  }, [replayFrom]);

  // O clique no desenho também repete, mas não desfaz a pausa: um toque sem querer não traz o movimento de volta.
  const replayOnTap = useCallback(() => {
    if (!motionPause.get()) replay();
  }, [replay]);

  // "Pular a introdução": vai direto ao quadro final e leva o foco ao título, no rodapé.
  const skipIntro = useCallback(() => {
    const clock = clockRef.current;
    if (clock) {
      startRef.current = clock.now() - end * 1000;
      clock.redraw();
    } else skippedRef.current = true; // a pintura ainda está carregando: `begin` abre no quadro final
    setFinished(true);
    titleRef.current?.focus();
  }, [end]);

  /** Desenho novo (a pintura acabou de carregar): a introdução parte do zero, ou do fim se a pessoa já pulou. */
  const begin = useCallback(() => {
    const skipped = skippedRef.current;
    skippedRef.current = false;
    startRef.current = performance.now() - (skipped ? end * 1000 : 0);
    setFinished(skipped);
  }, [end]);

  /** Liga um desenho ao relógio; devolve a função que desliga. */
  const connect = useCallback(
    ({ box, layout, draw }: Drawing) => {
      const still = window.matchMedia(REDUCED_MOTION).matches;
      let raf = 0;
      let timer = 0;
      let due = 0; // fim da espera curta
      let stoppedAt = 0;
      let ended = false;

      const cancel = () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        raf = timer = 0;
      };
      const schedule = () => {
        raf = requestAnimationFrame(tick);
      };
      const tick = (now: number) => {
        raf = 0;
        if (gate.running && now < due) return schedule();
        const t = still ? 0 : ((gate.running ? now : stoppedAt) - startRef.current) / 1000;
        const wait = draw(t);
        const isEnd = still || t >= end;
        if (isEnd && !ended) setFinished(true);
        ended = isEnd;
        if (still || !gate.running) return;
        due = wait && wait < SHORT_WAIT ? performance.now() + wait : 0;
        if (!wait || due) return schedule();
        timer = window.setTimeout(() => {
          timer = 0;
          schedule();
        }, wait);
      };
      // Pausa com a aba oculta, o desenho fora da tela ou o botão Pausar; ao voltar, o relógio segue de onde parou.
      const gate = createFrameGate((running, pausedMs) => {
        cancel();
        if (!running) {
          stoppedAt = performance.now();
          return;
        }
        startRef.current += pausedMs;
        if (!still) schedule();
      });
      // Parado, um quadro avulso redesenha o mesmo instante; rodando, o loop já desenha o próximo.
      const redraw = () => {
        if (gate.running && !still) return;
        drawNow();
      };
      const drawNow = () => {
        cancel();
        due = 0;
        tick(performance.now());
      };

      startRef.current = openingStart(startRef.current, performance.now(), end * 1000, motionPause.get());
      const onPause = () => gate.set("paused", motionPause.get(), performance.now());
      const onVisibility = () => gate.set("hidden", document.hidden, performance.now());
      // O estado de agora também conta: a tela pode abrir já pausada ou numa aba em segundo plano.
      onPause();
      onVisibility();
      const unsubscribe = motionPause.subscribe(onPause);
      document.addEventListener("visibilitychange", onVisibility);
      const io = new IntersectionObserver(([entry]) => gate.set("offscreen", !entry.isIntersecting, performance.now()));
      io.observe(box);

      clockRef.current = { now: () => (gate.running ? performance.now() : stoppedAt), redraw };
      layout();
      const ro = new ResizeObserver(() => {
        // Mudar o tamanho apaga o canvas: sem esperar o próximo quadro, para a tela não piscar.
        layout();
        drawNow();
      });
      ro.observe(box);
      schedule();

      return () => {
        clockRef.current = null;
        cancel();
        unsubscribe();
        document.removeEventListener("visibilitychange", onVisibility);
        io.disconnect();
        ro.disconnect();
      };
    },
    [end],
  );

  return { titleRef, reduced, done: finished || reduced, replay, replayOnTap, skipIntro, begin, connect };
};
