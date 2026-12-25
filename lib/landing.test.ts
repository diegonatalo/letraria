import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RAMP } from "@/lib/ascii";
import {
  FAQ,
  FEATURED_SLUGS,
  HERO_SLUG,
  HERO_TOUR,
  RAMP_COLORS,
  SHAPES,
  STEPS,
  THUMB_ASPECT,
  featuredWorks,
  rampStart,
  shortArtist,
  spellCount,
} from "@/lib/landing";
import { MOVED_PAGES } from "@/lib/redirects";
import { WORKS, getWork } from "@/lib/works";

/** Largura e altura de um JPEG, lidas do marcador SOF (início do quadro). */
const jpegSize = (file: string) => {
  const buf = readFileSync(file);
  let i = 2; // pula o SOI (FFD8)
  while (i < buf.length) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    // SOF0..SOF15, exceto DHT (C4), JPG (C8) e DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  throw new Error(`SOF não encontrado em ${file}`);
};

describe("landing", () => {
  it("as obras em destaque existem na galeria", () => {
    expect(featuredWorks().map((w) => w.slug)).toEqual(FEATURED_SLUGS);
  });

  it("a obra principal existe e os detalhes da visita ficam dentro da tela", () => {
    expect(getWork(HERO_SLUG)).toBeDefined();
    for (const stop of HERO_TOUR) {
      expect(stop.x).toBeGreaterThanOrEqual(0);
      expect(stop.x).toBeLessThanOrEqual(1);
      expect(stop.y).toBeGreaterThanOrEqual(0);
      expect(stop.y).toBeLessThanOrEqual(1);
    }
  });

  it("toda obra com quadro na landing tem a proporção da miniatura", () => {
    for (const slug of [HERO_SLUG, ...FEATURED_SLUGS]) expect(THUMB_ASPECT[slug]).toBeGreaterThan(0);
  });

  it("a proporção de cada miniatura confere com o arquivo JPEG", () => {
    for (const [slug, aspect] of Object.entries(THUMB_ASPECT)) {
      const { w, h } = jpegSize(path.join(process.cwd(), "public", "obras", `${slug}-thumb.jpg`));
      expect(aspect, slug).toBeCloseTo(w / h, 6);
    }
  });

  it("as formas apontam para páginas que existem no app", () => {
    for (const shape of SHAPES) expect(MOVED_PAGES).toContain(shape.slug);
  });

  it("tem 3 passos sem títulos repetidos", () => {
    expect(STEPS).toHaveLength(3);
    expect(new Set(STEPS.map((s) => s.title)).size).toBe(3);
  });

  it("o primeiro passo conta as obras e as formas que existem", () => {
    expect(STEPS[0].text).toContain(`${spellCount(WORKS.length, true)} pinturas`);
    expect(STEPS[0].text).toContain(`${spellCount(SHAPES.length)} formas`);
  });

  it("a forma do buquê misto tem o mesmo nome da página", () => {
    expect(SHAPES.find((s) => s.slug === "buque")?.title).toBe("Buquê de flores");
  });

  it("perguntas sem repetição", () => {
    expect(new Set(FAQ.map((f) => f.question)).size).toBe(FAQ.length);
  });
});

describe("rampa", () => {
  it("uma cor por caractere", () => {
    expect(RAMP_COLORS).toHaveLength(RAMP.length);
  });

  it("cada rótulo é o brilho do primeiro tom de cinza que usa o caractere", () => {
    // Conta à parte: o caractere i começa em (i / 14) ^ (1 / 0,55), no tom inteiro seguinte (0 a 255).
    const labels = [...RAMP].map((_, i) => rampStart(i));
    const expected = [...RAMP].map((_, i) => Math.floor((Math.ceil((i / 14) ** (1 / 0.55) * 255) / 255) * 100));
    expect(labels.map(Number)).toEqual(expected);
    expect(labels[0]).toBe("00");
    expect(labels[RAMP.indexOf("-")]).toBe("10");
    expect(labels[RAMP.indexOf("x")]).toBe("36");
    expect(labels[RAMP.indexOf("@")]).toBe("87");
  });
});

describe("shortArtist", () => {
  it.each([
    ["Vincent van Gogh", "Van Gogh"],
    ["Leonardo da Vinci", "Da Vinci"],
    ["Caspar David Friedrich", "Friedrich"],
    ["Michelangelo", "Michelangelo"],
  ])("%s -> %s", (artist, short) => {
    expect(shortArtist(artist)).toBe(short);
  });
});

describe("spellCount", () => {
  it("escreve por extenso no feminino", () => {
    expect(spellCount(3)).toBe("três");
    expect(spellCount(11, true)).toBe("Onze");
  });

  it("acima de doze, usa algarismos", () => {
    expect(spellCount(20)).toBe("20");
  });
});
