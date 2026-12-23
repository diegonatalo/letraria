import type { ResolvingMetadata } from "next";
import { BackLink } from "@/components/back-link";
import { HydrangeaBouquet } from "@/components/hydrangea-bouquet";
import { pageMetadata } from "@/lib/page-metadata";

const PAGE = {
  title: "Buquê de flores · Letraria",
  description: "Um buquê de hortênsia, girassol, rosa, tulipa, lírio e margaridas coloridas que cresce e floresce, desenhado só com caracteres coloridos.",
  path: "/app/buque",
};

export function generateMetadata(_: unknown, parent: ResolvingMetadata) {
  return pageMetadata(PAGE, parent);
}

export default function FlowerBouquet() {
  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden bg-[#050505]">
      <BackLink tone="rose" />
      <HydrangeaBouquet />
    </main>
  );
}
