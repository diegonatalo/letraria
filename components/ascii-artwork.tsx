"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AboutSheet } from "@/components/about-sheet";
import { BackLink } from "@/components/back-link";
import { PauseButton } from "@/components/pause-button";
import { SkipIntroButton } from "@/components/skip-intro-button";
import { motionPause, useMotionPaused } from "@/hooks/use-motion-paused";
import { FONT, RAMP, clamp } from "@/lib/ascii";
import { createFrameGate } from "@/lib/frame-gate";
import { createGlArt } from "@/lib/gl-art";

const MAX_ROWS = 130; // limita a grade em obras verticais

const ZOOM_START = 16;
const INTRO = 1.8; // segundos: a moldura se desenha e a pintura surge
const DELAY = 0.4; // segundos parado no zoom máximo, depois da introdução
const DURATION = 7; // segundos até a obra completa
const END = INTRO + DELAY + DURATION; // segundos até o quadro final
const FRAME_X = 5; // espessura da moldura em células (as células são ~0,6x mais estreitas que altas)
const FRAME_Y = 3;
// Sem WebGL2, cada quadro do canvas 2D redesenha dezenas de milhares de glifos: terminado o zoom,
// a ondulação e a cintilação seguem a ~15 fps em vez de 60.
const FALLBACK_IDLE_MS = 66;

const easeInOutSine = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2; // senoidal: mais suave nas pontas e sem arrastar no começo

type Neighbor = { href: string; title: string };

/** O que o efeito de desenho expõe aos botões: o relógio (parado na pausa), um quadro avulso e a pausa. */
type Control = { clock: () => number; redraw: () => void; setPaused: (paused: boolean) => void };

const ICON = "h-4 w-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";
const ROUND_BTN =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 text-slate-300 transition hover:border-gold hover:text-gold";

type Props = {
  /** Imagem de origem (caminho em /public). */
  src: string;
  /** Miniatura, usada no topo do painel "Sobre a obra". */
  thumb?: string;
  /** Obra anterior e próxima, para percorrer a coleção. */
  nav?: { prev: Neighbor; next: Neighbor };
  title: string;
  /** Linha de crédito exibida ao final, ex.: "Vincent van Gogh, 1889". */
  credit: string;
  /** Texto "Sobre a obra": um parágrafo por item. */
  about?: string[];
  /** Link do arquivo de origem da imagem. */
  source?: string;
};

export const AsciiArtwork = ({ src, thumb, nav, title, credit, about, source }: Props) => {
  const dimsRef = useRef({ w: 1, h: 1 });
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glHostRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const loadedSrcRef = useRef<string | null>(null);
  const startRef = useRef(0);
  const controlRef = useRef<Control | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const paused = useMotionPaused();
  const pausedRef = useRef(paused);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Vira false se o navegador derrubar o contexto WebGL: a obra segue no canvas 2D.
  const [useGl, setUseGl] = useState(true);
  const [done, setDone] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  // Com movimento reduzido a obra já nasce completa: o rodapé aparece de cara e não há zoom para repetir.
  const reduced = useSyncExternalStore(
    () => () => {},
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  // iPhone/Safari não oferece tela cheia em páginas: nesse caso o botão nem aparece.
  const canFullscreen = useSyncExternalStore(
    () => () => {},
    () => !!document.fullscreenEnabled,
    () => false,
  );
  // Acompanha a tela cheia também quando ela termina pelo Esc do navegador.
  const isFullscreen = useSyncExternalStore(
    (onChange) => {
      document.addEventListener("fullscreenchange", onChange);
      return () => document.removeEventListener("fullscreenchange", onChange);
    },
    () => !!document.fullscreenElement,
    () => false,
  );
  const closeAbout = useCallback(() => setAboutOpen(false), []);

  // Repetir pula a introdução: a moldura já está pronta, só o zoom recomeça. Repetir também tira a pausa.
  // O rodapé não fica inerte: o foco continua no botão "Repetir o zoom".
  const replay = useCallback(() => {
    controlRef.current?.setPaused(false);
    motionPause.set(false);
    startRef.current = performance.now() - INTRO * 1000;
    setDone(false);
  }, []);

  // "Pular a introdução": vai direto ao quadro final e leva o foco ao título, no rodapé.
  const skipIntro = useCallback(() => {
    const control = controlRef.current;
    if (control) {
      startRef.current = control.clock() - END * 1000;
      control.redraw();
    }
    setDone(true);
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
    controlRef.current?.setPaused(paused);
  }, [paused]);

  const toggleFullscreen = useCallback(() => {
    const op = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    op.catch(() => {}); // o navegador pode recusar (ex.: janelas embutidas)
  }, []);

  // Carrega a pintura uma vez (de novo a cada "Tentar de novo").
  // Com cacheComponents, voltar a uma tela escondida (React Activity) refaz os efeitos: se a pintura
  // já carregou, ela não é baixada de novo e o relógio não volta a zero, então a obra reaparece
  // como estava (no quadro final, se o zoom já tinha terminado) em vez de reiniciar o zoom com o rodapé à mostra.
  useEffect(() => {
    if (imgRef.current && loadedSrcRef.current === src) return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      loadedSrcRef.current = src;
      dimsRef.current = { w: img.naturalWidth, h: img.naturalHeight };
      startRef.current = performance.now();
      // Imagem nova: a introdução recomeça do zero, e o rodapé volta a esperar o fim do zoom.
      setDone(false);
      setReady(true);
    };
    img.onerror = () => {
      if (!cancelled) setLoadFailed(true);
    };
    img.src = src;
    return () => {
      cancelled = true;
      img.onload = img.onerror = null;
    };
  }, [src, attempt]);

  const retryLoad = useCallback(() => {
    setLoadFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const box = boxRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const img = imgRef.current!;
    // Na GPU (WebGL2) a pintura flui a 60 fps; sem WebGL2 o desenho cai para o canvas 2D, bem mais pesado.
    // Um canvas GL novo a cada execução: o dispose libera o contexto, e um contexto perdido não volta a servir.
    const glCanvas = document.createElement("canvas");
    glCanvas.className = "absolute left-0 top-0";
    glHostRef.current!.append(glCanvas);
    const art = useGl ? createGlArt(glCanvas, img) : null;
    // Perda de contexto (reset da GPU, falta de memória, contextos demais): segue no canvas 2D.
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseGl(false);
    };
    glCanvas.addEventListener("webglcontextlost", onContextLost);
    let pixels = new Uint8ClampedArray(0);
    if (!art) {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const cx2 = c.getContext("2d", { willReadFrequently: true })!;
      cx2.drawImage(img, 0, 0);
      pixels = cx2.getImageData(0, 0, c.width, c.height).data;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { w: SRC_W, h: SRC_H } = dimsRef.current;
    const aspect = SRC_W / SRC_H;

    let cols = 0;
    let rows = 0;
    let cw = 0;
    let ch = 0;
    let fontPx = 0;
    let offX = 0;
    let offY = 0;
    let frameX = 0;
    let frameY = 0;
    let totalCols = 0;
    let totalRows = 0;
    let dpr = 1;
    let overlayDirty = true;
    let tick = 0;
    const colorCache = new Map<number, string>();
    const bgCache = new Map<number, string>();

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = box.clientWidth;
      const H = box.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      const ratio = 0.6; // largura/altura do glifo monoespaçado
      totalCols = clamp(Math.floor(W / 6), 70, 230);
      cols = Math.min(totalCols - 2 * FRAME_X, Math.floor((MAX_ROWS * aspect) / ratio));
      totalCols = cols + 2 * FRAME_X;
      rows = Math.round((cols * ratio) / aspect);
      totalRows = rows + 2 * FRAME_Y;
      fontPx = Math.min(W / (totalCols * ratio), H / totalRows);
      ctx.font = `bold ${fontPx * dpr}px ${FONT}`;
      cw = ctx.measureText("M").width / dpr;
      ch = fontPx;
      frameX = (W - totalCols * cw) / 2;
      frameY = (H - totalRows * ch) / 2;
      offX = frameX + FRAME_X * cw;
      offY = frameY + FRAME_Y * ch;
      overlayDirty = true;
      art?.layout({ width: W, height: H, dpr, originX: offX, originY: offY, cw, ch, cols, rows, fontPx });
    };
    let raf = 0;
    let idleTimer = 0;
    let stoppedAt = 0;
    const stopLoop = () => {
      cancelAnimationFrame(raf);
      clearTimeout(idleTimer);
      raf = 0;
      idleTimer = 0;
    };
    // Pausa com a aba oculta, a obra fora da tela ou o botão Pausar; ao voltar, o relógio segue de onde parou.
    const gate = createFrameGate((running, pausedMs) => {
      stopLoop();
      if (!running) {
        stoppedAt = performance.now();
        return;
      }
      startRef.current += pausedMs;
      if (!reduced) raf = requestAnimationFrame(frame);
    });
    if (pausedRef.current) gate.set("paused", true, performance.now());
    // Parado, um quadro avulso redesenha o mesmo instante (o relógio não anda).
    const redraw = () => {
      if (gate.running && !reduced) return; // o loop já desenha o próximo quadro
      stopLoop();
      raf = requestAnimationFrame(frame);
    };
    controlRef.current = {
      clock: () => (gate.running ? performance.now() : stoppedAt),
      redraw,
      setPaused: (p) => gate.set("paused", p, performance.now()),
    };
    const onVisibility = () => gate.set("hidden", document.hidden, performance.now());
    document.addEventListener("visibilitychange", onVisibility);
    const io = new IntersectionObserver(([entry]) => gate.set("offscreen", !entry.isIntersecting, performance.now()));
    io.observe(box);
    layout();
    // Com movimento reduzido a obra é um quadro parado: só redesenha quando o tamanho muda.
    const ro = new ResizeObserver(() => {
      layout();
      if (reduced || !gate.running) redraw();
    });
    ro.observe(box);

    const sample = (u: number, v: number, out: number[]) => {
      const x = clamp(Math.floor(u * SRC_W), 0, SRC_W - 1);
      const y = clamp(Math.floor(v * SRC_H), 0, SRC_H - 1);
      const i = (y * SRC_W + x) * 4;
      out[0] += pixels[i];
      out[1] += pixels[i + 1];
      out[2] += pixels[i + 2];
    };

    // Moldura dourada: anéis concêntricos com chanfro (claro em cima/esquerda, escuro embaixo/direita).
    const drawFrame = (t: number, ip: number) => {
      ctx.textBaseline = "top";
      for (let j = 0; j < totalRows; j++) {
        const dy = Math.min(j, totalRows - 1 - j);
        for (let i = 0; i < totalCols; i++) {
          const dx = Math.min(i, totalCols - 1 - i);
          if (dx >= FRAME_X && dy >= FRAME_Y) continue;
          // Na introdução a moldura se desenha em diagonal, do canto superior esquerdo, com uma "caneta" brilhante.
          const key = (i / totalCols + j / totalRows) / 2;
          if (key > ip) continue;
          const pen = ip < 1 ? clamp(1 - (ip - key) * 14, 0, 1) : 0;
          const d = Math.min(dx * 0.6, dy); // distância física até a borda externa
          const corner = dx < FRAME_X && dy < FRAME_Y;
          const lit = i + j < (totalCols + totalRows) / 2 ? 1 : 0.55; // luz vinda do canto superior esquerdo
          let ch2: string;
          let tone: number;
          if (d < 0.6) {
            ch2 = (i + j) % 2 ? "#" : "@";
            tone = 0.8;
          } else if (d < 1.5) {
            ch2 = corner ? "&" : "~o"[(i + j) % 2];
            tone = 1;
          } else if (d < 2.4) {
            ch2 = corner ? "%" : "=-"[(i >> 1) % 2];
            tone = 0.9;
          } else {
            ch2 = (i + j) % 2 ? "'" : ".";
            tone = 0.6;
          }
          const shine = 0.85 + 0.15 * Math.sin(t * 1.6 + (i + j) * 0.25);
          const f = tone * lit * shine * (1 + pen * 0.9);
          const r = clamp(255 * f, 0, 255) | 0;
          const g = clamp(200 * f, 0, 255) | 0;
          const b = clamp(70 * f, 0, 255) | 0;
          const x = frameX + i * cw;
          const y = frameY + j * ch;
          ctx.fillStyle = `rgb(${r * 0.28 | 0},${g * 0.24 | 0},${b * 0.2 | 0})`;
          ctx.fillRect(x, y, cw + 0.5, ch + 0.5);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillText(ch2, x, y);
        }
      }
    };

    let finished = false;
    const acc = [0, 0, 0];

    const frame = (now: number) => {
      // Tempo parado com movimento reduzido: sem ondulação, cintilação nem brilho na moldura.
      const t = reduced ? 0 : ((gate.running ? now : stoppedAt) - startRef.current) / 1000;
      const p = reduced ? 1 : clamp((t - INTRO - DELAY) / DURATION, 0, 1);
      const ip = reduced ? 1 : clamp(t / (INTRO * 0.8), 0, 1) * 1.1; // progresso da moldura (passa de 1 para fechar os cantos)
      const alpha = reduced ? 1 : clamp((t - INTRO * 0.6) / 0.9, 0, 1); // a pintura surge de dentro da moldura
      if (p >= 1 && !finished) {
        finished = true;
        setDone(true);
      } else if (p < 1) finished = false;

      const e = easeInOutSine(p);
      const z = Math.exp(Math.log(ZOOM_START) * (1 - e));
      // O zoom é sempre centrado no meio da obra, sem deslocamento.
      const cx = 0.5;
      const cy = 0.5;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `bold ${fontPx}px ${FONT}`;
      ctx.textBaseline = "top";

      if (art) {
        art.draw({ t, z, alpha });
        // A moldura é pequena e muda devagar: depois da introdução basta redesenhá-la a cada 3 quadros.
        if (overlayDirty || t < INTRO + 0.2 || ++tick % 3 === 0) {
          overlayDirty = false;
          ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
          drawFrame(t, ip);
        }
        if (!reduced && gate.running) raf = requestAnimationFrame(frame);
        return;
      }

      ctx.fillStyle = "#02040a";
      ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      const sub = z > 4 ? 1 : 2; // subamostras por eixo (antialiasing quando afastado)
      const n = RAMP.length;
      ctx.globalAlpha = alpha;
      for (let j = 0; alpha > 0 && j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const nu = (i + 0.5) / cols - 0.5;
          const nv = (j + 0.5) / rows - 0.5;
          // Ondulação suave, como se o céu respirasse.
          const wob = 0.0016 / Math.sqrt(z);
          const u = cx + nu / z + wob * Math.sin(nv * 22 + t * 1.3);
          const v = cy + nv / z + wob * Math.sin(nu * 18 - t * 1.1);
          acc[0] = acc[1] = acc[2] = 0;
          const stepU = 1 / (cols * z * sub);
          const stepV = 1 / (rows * z * sub);
          for (let sy = 0; sy < sub; sy++)
            for (let sx = 0; sx < sub; sx++) sample(u + (sx - (sub - 1) / 2) * stepU, v + (sy - (sub - 1) / 2) * stepV, acc);
          const k = sub * sub;
          let r = acc[0] / k;
          let g = acc[1] / k;
          let b = acc[2] / k;
          let lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          // Cintilação nas partes claras (estrelas, lua, janelas).
          const tw = lum > 0.55 ? 0.12 * Math.sin(t * 3 + i * 1.7 + j * 2.3) : 0;
          lum = clamp(Math.pow(lum, 0.55) + tw, 0, 1);
          const idx = clamp(Math.floor(lum * n), 0, n - 1);
          // Fundo: a cor da célula escurecida mantém a pintura legível; o glifo vai por cima, vivo.
          const bgKey = ((r * 0.42) << 16) | ((g * 0.42) << 8) | (b * 0.42);
          let bg = bgCache.get(bgKey);
          if (!bg) {
            bg = `rgb(${bgKey >> 16},${(bgKey >> 8) & 255},${bgKey & 255})`;
            bgCache.set(bgKey, bg);
          }
          ctx.fillStyle = bg;
          ctx.fillRect(offX + i * cw, offY + j * ch, cw + 0.5, ch + 0.5);
          const mx = Math.max(r, g, b, 1);
          const boost = clamp(215 / mx, 1, 2.2);
          r = clamp(r * boost, 0, 255) & 0xf8;
          g = clamp(g * boost, 0, 255) & 0xf8;
          b = clamp(b * boost, 0, 255) & 0xf8;
          const key = (r << 16) | (g << 8) | b;
          let style = colorCache.get(key);
          if (!style) {
            style = `rgb(${r},${g},${b})`;
            colorCache.set(key, style);
          }
          ctx.fillStyle = style;
          ctx.fillText(RAMP[idx], offX + i * cw, offY + j * ch);
        }
      }
      ctx.globalAlpha = 1;
      drawFrame(t, ip);
      if (reduced || !gate.running) return;
      if (p < 1) raf = requestAnimationFrame(frame);
      else
        idleTimer = window.setTimeout(() => {
          idleTimer = 0;
          raf = requestAnimationFrame(frame);
        }, FALLBACK_IDLE_MS);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      controlRef.current = null;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      // Sai antes do dispose: o loseContext dele dispara o mesmo evento.
      glCanvas.removeEventListener("webglcontextlost", onContextLost);
      art?.dispose();
      glCanvas.remove();
    };
  }, [ready, useGl]);
  return (
    <div className="relative flex h-full w-full flex-col">
      {/* Com o painel "Sobre" aberto, o resto fica inerte (o "← Galeria", a obra e o rodapé):
          nem o Tab nem o cursor do leitor de tela saem dele. */}
      <BackLink inert={aboutOpen} />
      {!(done || reduced) && <SkipIntroButton inert={aboutOpen} onSkip={skipIntro} />}
      <div ref={boxRef} inert={aboutOpen} className="relative min-h-0 flex-1" onClick={reduced ? undefined : replay}>
        {/* O canvas WebGL é criado no efeito de desenho, dentro deste contêiner. */}
        <div ref={glHostRef} aria-hidden />
        <canvas ref={canvasRef} className="absolute left-0 top-0" aria-label={`${title} em arte ASCII animada`} role="img" />
        {!ready && !loadFailed && (
          <p className="absolute inset-0 grid place-items-center font-mono text-sm text-slate-400">carregando a pintura…</p>
        )}
        {loadFailed && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-mono text-sm text-slate-300">Não foi possível carregar a pintura.</p>
            <button
              onClick={(e) => {
                e.stopPropagation(); // o clique na área da obra repete o zoom
                retryLoad();
              }}
              className="inline-flex h-9 items-center rounded-full border border-gold/60 bg-gold/10 px-4 font-mono text-xs text-gold-light transition hover:bg-gold/20"
            >
              Tentar de novo
            </button>
          </div>
        )}
      </div>
      <footer
        // Esmaecido durante a introdução, mas nunca inerte: o título e os controles ficam no Tab e no
        // leitor de tela desde o início, e o rodapé aparece assim que algo dentro dele recebe o foco.
        inert={aboutOpen}
        className={`flex flex-col gap-3 px-4 pb-4 pt-2 transition-opacity duration-1000 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${done || reduced ? "opacity-100" : "pointer-events-none opacity-0 focus-within:pointer-events-auto focus-within:opacity-100"}`}
      >
        <div className="min-w-0">
          <h1 ref={titleRef} tabIndex={-1} className="font-display text-xl leading-tight text-gold-light outline-none sm:text-2xl">
            {title}
          </h1>
          <p className="font-mono text-xs text-slate-400">{credit}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {nav && (
            <>
              <Link href={nav.prev.href} aria-label={`Obra anterior: ${nav.prev.title}`} title={nav.prev.title} className={ROUND_BTN}>
                <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </Link>
              <Link href={nav.next.href} aria-label={`Próxima obra: ${nav.next.title}`} title={nav.next.title} className={ROUND_BTN}>
                <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </>
          )}
          {about && (
            <button
              onClick={() => setAboutOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-gold/60 bg-gold/10 px-4 font-mono text-xs text-gold-light transition hover:bg-gold/20"
            >
              <span aria-hidden>✦</span> Sobre a obra
            </button>
          )}
          {!reduced && <PauseButton className={`${ROUND_BTN} aria-pressed:border-gold aria-pressed:text-gold`} />}
          {!reduced && (
            <button onClick={replay} aria-label="Repetir o zoom" title="Repetir o zoom" className={ROUND_BTN}>
              <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </button>
          )}
          {canFullscreen && (
            <button
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
              title={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
              className={ROUND_BTN}
            >
              <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
                <path d={isFullscreen ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
              </svg>
            </button>
          )}
        </div>
      </footer>

      {about && aboutOpen && (
        <AboutSheet title={title} credit={credit} about={about} thumb={thumb} source={source} onClose={closeAbout} />
      )}
    </div>
  );
};
