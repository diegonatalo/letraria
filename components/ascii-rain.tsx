"use client";

import { useEffect, useRef } from "react";
import { motionPause } from "@/hooks/use-motion-paused";
import { FONT } from "@/lib/ascii";

const CELL = 16;
const GLYPHS = "LETRARIA·TEAMO♥*+:.";
const STEP_MS = 110;

/** Chuva de letras bem discreta, só para dar vida ao fundo da galeria. Para com o botão "Pausar animação". */
export const AsciiRain = ({ className = "" }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cols = 0;
    let heads: number[] = [];
    let rows = 0;
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      cols = Math.ceil(canvas.width / CELL);
      rows = Math.ceil(canvas.height / CELL);
      heads = Array.from({ length: cols }, () => -Math.floor(Math.random() * rows));
      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    // Desenha a cerca de 9 quadros por segundo: um timer só acorda quando há o que desenhar,
    // em vez de um rAF a 60 fps que descarta a maioria dos quadros.
    // Com a aba oculta o timer para de vez (o rAF fazia isso sozinho) e volta ao reaparecer.
    let timer = 0;
    const halted = () => document.hidden || motionPause.get();
    const tick = () => {
      timer = halted() ? 0 : window.setTimeout(tick, STEP_MS);
      ctx.fillStyle = "rgba(2,4,10,0.16)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `bold ${CELL - 2}px ${FONT}`;
      ctx.textBaseline = "top";
      for (let i = 0; i < cols; i++) {
        const y = heads[i];
        if (y >= 0 && y < rows) {
          ctx.fillStyle = "rgb(245,199,106)";
          ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], i * CELL, y * CELL);
        }
        // Colunas sorteadas esperam um pouco antes de recomeçar.
        if (y <= rows + 2) heads[i] = y + 1;
        else if (Math.random() < 0.04) heads[i] = -1;
      }
    };
    const onVisibility = () => {
      if (!halted() && !timer) timer = window.setTimeout(tick, STEP_MS);
    };
    document.addEventListener("visibilitychange", onVisibility);
    // Pausado, o timer para e a chuva fica congelada no quadro atual; ao continuar, segue.
    const unsubscribe = motionPause.subscribe(() => {
      if (motionPause.get()) {
        clearTimeout(timer);
        timer = 0;
      } else onVisibility();
    });
    if (!halted()) timer = window.setTimeout(tick, STEP_MS);
    return () => {
      unsubscribe();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={className} />;
};
