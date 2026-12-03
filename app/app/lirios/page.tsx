import { BackLink } from "@/components/back-link";
import { LilyBouquet } from "@/components/lily-bouquet";

const TITLE = "Lírios · Letraria";
const DESCRIPTION = "Um buquê de lírios que cresce e se abre, desenhado só com caracteres coloridos. Passe o mouse para afastar as letras.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/app/lirios" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/app/lirios" },
  twitter: { title: TITLE, description: DESCRIPTION },
};

export default function Lilies() {
  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden bg-[#050505]">
      <BackLink tone="rose" />
      <LilyBouquet />
    </main>
  );
}
