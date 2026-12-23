import type { Metadata, ResolvingMetadata } from "next";

type Page = { title: string; description: string; path: string };

/**
 * Metadados de uma página com título e descrição próprios. Quem define `openGraph` ou `twitter`
 * substitui os da raiz por inteiro, com a imagem junto: aqui ela (`app/opengraph-image.jpg`, com o
 * texto alternativo) vem de `parent`, e com ela o Next usa o card grande (`summary_large_image`).
 */
export const pageMetadata = async ({ title, description, path }: Page, parent: ResolvingMetadata): Promise<Metadata> => {
  const images = (await parent).openGraph?.images ?? [];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images },
    twitter: { title, description, images },
  };
};
