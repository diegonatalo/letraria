import type { ResolvingMetadata } from "next";
import { BackLink } from "@/components/back-link";
import { LilyBouquet } from "@/components/lily-bouquet";
import { pageMetadata } from "@/lib/page-metadata";

const PAGE = {
  title: "Lírios · Letraria",
  description: "Um buquê de lírios que cresce e se abre, desenhado só com caracteres coloridos. Passe o mouse para afastar as letras.",
  path: "/app/lirios",
};

export function generateMetadata(_: unknown, parent: ResolvingMetadata) {
  return pageMetadata(PAGE, parent);
}

export default function Lilies() {
  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden bg-[#050505]">
      <BackLink tone="rose" />
      <LilyBouquet />
    </main>
  );
}
