import type { Metadata, ResolvingMetadata } from "next";
import { SITE_NAME } from "@/lib/site";

type Page = { title: string; description: string; path: string };

/**
 * Metadados de uma página com título e descrição próprios. Quem define `openGraph` ou `twitter`
 * substitui os da raiz por inteiro: o nome do site e o idioma se repetem aqui, e a imagem
 * (`app/opengraph-image.jpg`, com o texto alternativo) vem de `parent`. Com ela, o Next usa o card
 * grande (`summary_large_image`).
 */
export const pageMetadata = async ({ title, description, path }: Page, parent: ResolvingMetadata): Promise<Metadata> => {
  const images = (await parent).openGraph?.images ?? [];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "pt_BR", title, description, url: path, images },
    twitter: { title, description, images },
  };
};
