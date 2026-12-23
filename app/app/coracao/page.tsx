import type { ResolvingMetadata } from "next";
import { BackLink } from "@/components/back-link";
import { AsciiHeart } from "@/components/ascii-heart";
import { pageMetadata } from "@/lib/page-metadata";

const PAGE = {
  title: "Coração · Letraria",
  description: "Um coração que se desenha em contorno e se preenche com palavras de amor e carinho.",
  path: "/app/coracao",
};

export function generateMetadata(_: unknown, parent: ResolvingMetadata) {
  return pageMetadata(PAGE, parent);
}

export default function Heart() {
  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden bg-[#07020a]">
      <BackLink tone="rose" />
      <AsciiHeart />
    </main>
  );
}
