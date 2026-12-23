import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { AsciiArtwork } from "@/components/ascii-artwork";
import { pageMetadata } from "@/lib/page-metadata";
import { WORKS, getWork, workImage, workThumb } from "@/lib/works";

// A obra lê `params` fora de <Suspense>: sem isto, o Next acusa na navegação que a rota
// não tem casca instantânea. As páginas continuam pré-geradas por generateStaticParams.
export const instant = false;

export function generateStaticParams() {
  return WORKS.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }, parent: ResolvingMetadata): Promise<Metadata> {
  const work = getWork((await params).slug);
  if (!work) return {};
  return pageMetadata(
    {
      title: `${work.title} · Letraria`,
      description: `${work.title}, de ${work.artist} (${work.year}), em ASCII colorido: um zoom do centro até a obra inteira.`,
      path: `/app/${work.slug}`,
    },
    parent,
  );
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const work = getWork((await params).slug);
  if (!work) notFound();

  const i = WORKS.findIndex((w) => w.slug === work.slug);
  const prev = WORKS[(i - 1 + WORKS.length) % WORKS.length];
  const next = WORKS[(i + 1) % WORKS.length];

  return (
    <main id="conteudo" className="relative h-dvh w-full overflow-hidden">
      <AsciiArtwork
        key={work.slug}
        src={workImage(work)}
        thumb={workThumb(work)}
        title={work.title}
        credit={`${work.artist}, ${work.year}`}
        about={work.about}
        source={work.source}
        nav={{
          prev: { href: `/app/${prev.slug}`, title: prev.title },
          next: { href: `/app/${next.slug}`, title: next.title },
        }}
      />
    </main>
  );
}
