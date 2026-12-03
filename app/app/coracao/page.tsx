import { BackLink } from "@/components/back-link";
import { AsciiHeart } from "@/components/ascii-heart";

const TITLE = "Coração · Letraria";
const DESCRIPTION = "Um coração que se desenha em contorno e se preenche com palavras de amor e carinho.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/app/coracao" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/app/coracao" },
  twitter: { title: TITLE, description: DESCRIPTION },
};

export default function Heart() {
  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden bg-[#07020a]">
      <BackLink tone="rose" />
      <AsciiHeart />
    </main>
  );
}
