import type { ResolvedMetadata } from "next";
import { describe, expect, it } from "vitest";
import { pageMetadata } from "@/lib/page-metadata";

const PAGE = { title: "Coração · Letraria", description: "Um coração de palavras.", path: "/app/coracao" };
const IMAGE = { url: "https://exemplo.test/opengraph-image.jpg", width: 1200, height: 630, alt: "Letraria" };

const parent = (images?: (typeof IMAGE)[]) =>
  Promise.resolve({ openGraph: images ? { images } : null } as unknown as ResolvedMetadata);

describe("pageMetadata", () => {
  it("usa o título e a descrição da página, com a imagem da raiz no Open Graph e no Twitter", async () => {
    const { title, description } = PAGE;
    expect(await pageMetadata(PAGE, parent([IMAGE]))).toEqual({
      title,
      description,
      alternates: { canonical: "/app/coracao" },
      openGraph: { type: "website", siteName: "Letraria", locale: "pt_BR", title, description, url: "/app/coracao", images: [IMAGE] },
      twitter: { title, description, images: [IMAGE] },
    });
  });

  it("não quebra se a raiz não tiver imagem", async () => {
    expect((await pageMetadata(PAGE, parent())).openGraph).toMatchObject({ images: [] });
  });
});
