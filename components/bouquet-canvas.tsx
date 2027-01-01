"use client";

import { useEffect, useRef } from "react";
import { PauseButton } from "@/components/pause-button";
import { SkipIntroButton } from "@/components/skip-intro-button";
import { useDrawingScreen } from "@/hooks/use-drawing-screen";
import { growthProgress, openProgress, restAfter, SWAY_AMP, swayGate, swayTerm, TIMELINE_END } from "@/lib/animation";
import { clamp, FONT, RAMP } from "@/lib/ascii";
import { gapFits, sampleGap } from "@/lib/density";
import { createGlyphSheet, type GlyphSheet } from "@/lib/glyph-sheet";
import { type BouquetOf, type Engine, PointBuffer, poseStatics } from "@/lib/lily";
import { mulberry32 } from "@/lib/random";
import { type Settled, settleBouquet } from "@/lib/settled-bouquet";
import { relaxSprings, springStep } from "@/lib/spring";

const BG = "#050505";
const BG_PIXEL = 0xff050505; // o mesmo, num pixel RGBA
const RADIUS = 80; // raio de repulsão do mouse (px)
const STARS = 140;

type Props<F extends { delay: number; sid: number }> = {
  engine: Engine<F>;
  title: string;
  subtitle: string;
  label: string;
  mouse?: boolean; // letras fogem do cursor
  grid?: { div: number; min: number; max: number }; // tamanho da fonte: altura / div, entre min e max (px)
};

const RAMP_CODES = Uint8Array.from(RAMP, (ch) => ch.charCodeAt(0));

/** O buquê montado, guardado para voltar à tela sem esperar por ele de novo. */
type Cloud<F extends { delay: number; sid: number }> = {
  engine: Engine<F>;
  // O tamanho na tela sai da nuvem inteira; o desenho usa só os pontos que as letras desta tela mostram.
  bounds: BouquetOf<F>["bounds"];
  stems: number;
  gap: number; // distância entre os pontos da nuvem em uso
  bq?: BouquetOf<F>;
  settled?: Settled; // montado no primeiro quadro com todas as flores abertas
};

const DEFAULT_GRID = { div: 170, min: 5, max: 8 };
const END = TIMELINE_END + 0.5; // segundos até o buquê pronto

const SHAPE_BTN =
  "inline-flex items-center gap-2 rounded-full border border-rose-900 px-4 py-1.5 font-mono text-xs text-rose-200 transition hover:border-rose-300 hover:text-rose-100 aria-pressed:border-rose-300 aria-pressed:text-rose-100";

export const BouquetCanvas = <F extends { delay: number; sid: number }>({ engine, title, subtitle, label, mouse: mouseFx = true, grid = DEFAULT_GRID }: Props<F>) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cloudRef = useRef<Cloud<F>>(null);
  const { titleRef, reduced, done, replay, skipIntro, connect } = useDrawingScreen({ end: END });

  useEffect(() => {
    const box = boxRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (cloudRef.current?.engine !== engine) {
      const { bounds, stems } = engine.build();
      cloudRef.current = { engine, bounds, stems, gap: 0 };
    }
    const cloud = cloudRef.current;
    const { bounds, stems } = cloud;
    let bq: BouquetOf<F>;
    let out: PointBuffer;
    const terms = new Float32Array(stems);
    const phases = Float32Array.from({ length: stems }, (_, i) => (i * 2.399) % (Math.PI * 2));

    const rnd = mulberry32(99);
    const stars = Array.from({ length: STARS }, () => ({ x: rnd(), y: rnd(), ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.8, s: rnd() < 0.15 ? 2 : 1 }));

    let W = 0;
    let H = 0;
    let dpr = 1;
    let fontPx = 10;
    let cw = 6;
    let cols = 0;
    let rows = 0;
    let scale = 1;
    let ox = 0;
    let oy = 0;
    let owner = new Int32Array(0);
    let zbuf = new Float32Array(0);
    let dispX = new Float32Array(0);
    let dispY = new Float32Array(0);
    let velX = new Float32Array(0);
    let velY = new Float32Array(0);
    // As letras são montadas numa imagem do tamanho do buquê, em pixels do canvas, e copiadas de uma vez.
    const sheetCtx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    let image: ImageData;
    let pixels = new Uint32Array(0);
    let sheet: GlyphSheet;
    let layerX = 0;
    let layerY = 0;
    // As células que a imagem cobre: só elas podem ter letra.
    let firstCol = 0;
    let lastCol = 0;
    let firstRow = 0;
    let lastRow = 0;
    const mouse = { x: -1e4, y: -1e4, on: false };

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = box.clientWidth;
      H = box.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      fontPx = clamp(Math.round(H / grid.div), grid.min, grid.max);
      ctx.font = `bold ${fontPx * dpr}px ${FONT}`;
      cw = ctx.measureText("M").width / dpr;
      cols = Math.max(1, Math.floor(W / cw));
      rows = Math.max(1, Math.floor(H / fontPx));
      const n = cols * rows;
      owner = new Int32Array(n);
      zbuf = new Float32Array(n);
      dispX = new Float32Array(n);
      dispY = new Float32Array(n);
      velX = new Float32Array(n);
      velY = new Float32Array(n);

      const b = bounds;
      scale = Math.min((H * 0.7) / (b.ymax - b.ymin), (W * 0.92) / (b.xmax - b.xmin));
      ox = W / 2 - ((b.xmin + b.xmax) / 2) * scale;
      oy = H / 2 + ((b.ymin + b.ymax) / 2) * scale;

      const needed = sampleGap(cw, scale);
      if (!cloud.bq || !gapFits(cloud.gap, needed)) {
        cloud.gap = needed;
        cloud.bq = engine.build(needed);
        cloud.settled = undefined;
      }
      if (bq !== cloud.bq) {
        bq = cloud.bq;
        out = new PointBuffer(bq.capacity);
      }

      // Folga em volta do buquê: o balanço, as flores se abrindo e as letras que o mouse empurra.
      const margin = (0.1 + 2 * SWAY_AMP) * scale + (mouseFx ? RADIUS : 0);
      layerX = Math.floor((ox + b.xmin * scale - margin) * dpr);
      layerY = Math.floor((oy - b.ymax * scale - margin) * dpr);
      const layerSize = (units: number) => Math.max(1, Math.ceil((units * scale + margin * 2) * dpr));
      image = ctx.createImageData(layerSize(b.xmax - b.xmin), layerSize(b.ymax - b.ymin));
      pixels = new Uint32Array(image.data.buffer);
      firstCol = clamp(Math.floor(layerX / dpr / cw), 0, cols);
      lastCol = clamp(Math.ceil((layerX + image.width) / dpr / cw), 0, cols);
      firstRow = clamp(Math.floor(layerY / dpr / fontPx), 0, rows);
      lastRow = clamp(Math.ceil((layerY + image.height) / dpr / fontPx), 0, rows);
      sheet = createGlyphSheet(sheetCtx, `bold ${fontPx * dpr}px ${FONT}`, fontPx * dpr, pixels, image.width);
    };

    let last = 0;
    let moving = false; // letras empurradas pelo mouse ainda voltando ao lugar
    let cost = 0; // quanto custa um quadro do buquê pronto (ms)

    const draw = (t: number) => {
      const startedAt = performance.now();
      const P = still ? 1.2 : growthProgress(t);
      const gate = still ? 0 : swayGate(t);
      for (let i = 0; i < terms.length; i++) terms[i] = swayTerm(t, phases[i]);
      let pts = out;
      if (!still && t >= TIMELINE_END) {
        const settled = (cloud.settled ??= settleBouquet(bq, engine.poseFlower, { w: cw / scale, h: fontPx / scale }));
        settled.pose(terms);
        pts = settled.points;
      } else {
        out.n = 0;
        poseStatics(bq.statics, P, terms, gate, out);
        for (const f of bq.flowers) engine.poseFlower(f, still ? 1 : openProgress(t, f.delay), P, terms[f.sid], gate, out);
      }

      // Um caractere por célula: vence o ponto mais próximo do espectador.
      owner.fill(-1);
      zbuf.fill(-1e9);
      const ix = 1 / cw;
      const iy = 1 / fontPx;
      const { n, x: px, y: py, z: pz } = pts;
      for (let i = 0; i < n; i++) {
        const c = ((ox + px[i] * scale) * ix) | 0;
        const r = ((oy - py[i] * scale) * iy) | 0;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const k = r * cols + c;
        const z = pz[i];
        if (z > zbuf[k]) {
          zbuf[k] = z;
          owner[k] = i;
        }
      }

      // Mola: os caracteres perto do cursor são empurrados e voltam.
      const dt = springStep(t, last);
      last = t;
      if (mouse.on && !still) {
        const c0 = Math.max(0, Math.floor((mouse.x - RADIUS) / cw));
        const c1 = Math.min(cols - 1, Math.ceil((mouse.x + RADIUS) / cw));
        const r0 = Math.max(0, Math.floor((mouse.y - RADIUS) / fontPx));
        const r1 = Math.min(rows - 1, Math.ceil((mouse.y + RADIUS) / fontPx));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const dx = (c + 0.5) * cw - mouse.x;
            const dy = (r + 0.5) * fontPx - mouse.y;
            const d = Math.hypot(dx, dy);
            if (d >= RADIUS) continue;
            const f = 1 - d / RADIUS;
            const k = r * cols + c;
            const push = (f * f * 5200 * dt) / (d || 1);
            velX[k] += dx * push;
            velY[k] += dy * push;
          }
        }
      }
      if (mouse.on || moving) moving = !still && relaxSprings(dispX, dispY, velX, velY, dt);

      const hover = mouse.on && !still;
      pixels.fill(BG_PIXEL);
      for (let r = firstRow; r < lastRow; r++) {
        for (let c = firstCol; c < lastCol; c++) {
          const k = r * cols + c;
          const i = owner[k];
          if (i < 0) continue;
          const x = c * cw;
          const y = r * fontPx;
          let lum = pts.lumAt(i, t);
          let hv = 0;
          if (hover) {
            const d = Math.hypot(x + cw / 2 - mouse.x, y + fontPx / 2 - mouse.y);
            if (d < RADIUS) hv = 1 - d / RADIUS;
          }
          lum = clamp(lum + hv * 0.4, 0, 1);
          const f = 0.5 + 0.7 * lum;
          const w = hv * 70;
          const rr = Math.min(255, pts.r[i] * f + w);
          const gg = Math.min(255, pts.g[i] * f + w);
          const bb = Math.min(255, pts.b[i] * f + w);
          sheet.stamp(pts.ch[i] || RAMP_CODES[Math.min(RAMP_CODES.length - 1, (lum * RAMP_CODES.length) | 0)], (x + dispX[k]) * dpr - layerX, (y + dispY[k]) * dpr - layerY, rr, gg, bb);
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, W, H);
      ctx.putImageData(image, layerX, layerY);

      // As estrelas ficam atrás das letras: onde há uma letra, a estrela não aparece.
      ctx.fillStyle = "#fff";
      for (const s of stars) {
        const sx = Math.round(s.x * W * dpr) - layerX;
        const sy = Math.round(s.y * H * dpr) - layerY;
        if (sx >= 0 && sy >= 0 && sx < image.width && sy < image.height && pixels[sy * image.width + sx] !== BG_PIXEL) continue;
        ctx.globalAlpha = still ? 0.4 : 0.12 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
        ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
      }
      ctx.globalAlpha = 1;

      if (t < END || hover || moving) return;
      cost += (performance.now() - startedAt - cost) * (cost ? 0.2 : 1);
      return restAfter(cost);
    };

    const disconnect = connect({ box, layout, draw });

    const rect = () => canvas.getBoundingClientRect();
    const move = (e: PointerEvent) => {
      const b = rect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
      mouse.on = true;
    };
    const leave = () => {
      mouse.on = false;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") leave();
    };
    if (mouseFx) {
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerdown", move);
      canvas.addEventListener("pointerleave", leave);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", leave);
    }

    return () => {
      disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", leave);
    };
  }, [engine, mouseFx, grid, connect]);

  return (
    <div className="relative flex h-full w-full flex-col">
      {!done && <SkipIntroButton onSkip={skipIntro} />}
      <div ref={boxRef} className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          // Com o efeito do mouse, arrastar o dedo afasta as letras em vez de rolar; a pinça sempre amplia a página.
          className={mouseFx ? "block touch-pinch-zoom" : "block"}
          aria-label={label}
          role="img"
        />
      </div>
      {/* Visível e clicável desde o início: dá para pausar sem esperar a introdução. */}
      <footer className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div>
          <h1 ref={titleRef} tabIndex={-1} className="font-display text-xl leading-tight text-rose-100 outline-none sm:text-2xl">
            {title}
          </h1>
          <p className="font-mono text-xs text-rose-200/60">{subtitle}</p>
        </div>
        {!reduced && (
          <div className="flex items-center gap-2">
            <PauseButton text className={SHAPE_BTN} />
            <button onClick={replay} className={SHAPE_BTN}>
              <span aria-hidden>↻</span> Repetir
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
