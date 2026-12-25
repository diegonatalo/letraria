"use client";

import { useEffect, useRef } from "react";

const SECTIONS = ["O contexto", "A mensagem", "Curiosidade"];

const ICON = "h-4 w-4 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]";
const ROUND_BTN =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 text-slate-300 transition hover:border-gold hover:text-gold";

type Props = {
  open: boolean;
  title: string;
  credit: string;
  /** Um parágrafo por seção. */
  about: string[];
  /** Miniatura no topo do painel. */
  thumb?: string;
  /** Link do arquivo de origem da imagem. */
  source?: string;
  onClose: () => void;
};

/**
 * Painel "Sobre a obra". Fechado, fica no HTML com `hidden`: o texto existe para buscadores e sem
 * JavaScript, mas ninguém o vê nem chega a ele pelo teclado. Aberto, prende o foco (Tab e Shift+Tab
 * circulam dentro dele), fecha com Esc ou com um clique fora e, ao fechar, devolve o foco a quem o abriu.
 */
export const AboutSheet = ({ open, title, credit, about, thumb, source, onClose }: Props) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab") return;
      const items = sheetRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!items || items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  return (
    <div
      hidden={!open}
      className="sheet-backdrop absolute inset-0 z-20 flex justify-end bg-black/70 backdrop-blur-[2px] max-sm:items-end"
      onClick={onClose}
    >
      <aside
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Sobre ${title}`}
        onClick={(e) => e.stopPropagation()}
        className="sheet overflow-y-auto border-gold/20 bg-night-2 text-slate-300 shadow-2xl max-sm:max-h-[88%] max-sm:w-full max-sm:rounded-t-2xl max-sm:border-t sm:h-full sm:w-full sm:max-w-md sm:border-l"
      >
        {thumb && (
          <div className="relative h-36 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb} alt="" loading="lazy" className="h-full w-full object-cover opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-t from-night-2 via-night-2/40 to-transparent" />
          </div>
        )}
        <div className={`px-6 pb-8 ${thumb ? "-mt-14 relative" : "pt-6"}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl leading-tight text-gold-light">{title}</h2>
              <p className="mt-1 font-mono text-xs text-slate-400">{credit}</p>
            </div>
            <button ref={closeRef} onClick={onClose} aria-label="Fechar" className={ROUND_BTN}>
              <svg viewBox="0 0 24 24" className={ICON} aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <p aria-hidden className="my-5 font-mono text-xs tracking-widest text-gold/50">
            ──── ✦ ────
          </p>
          <div className="space-y-6 text-[15px] leading-relaxed">
            {about.map((text, i) => (
              <section key={i}>
                <h3 className="mb-1.5 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-gold">
                  <span className="text-gold/80">{String(i + 1).padStart(2, "0")}</span>
                  {SECTIONS[i] ?? "Mais"}
                </h3>
                <p>{text}</p>
              </section>
            ))}
          </div>
          {source && (
            <p className="mt-8 text-xs text-slate-400">
              Imagem em domínio público,{" "}
              <a href={source} target="_blank" rel="noreferrer" className="underline hover:text-gold">
                arquivo na Wikimedia Commons
              </a>
              .
            </p>
          )}
        </div>
      </aside>
    </div>
  );
};
