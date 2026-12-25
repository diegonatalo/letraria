import type { ResolvingMetadata } from "next";
import { GalleryScreen } from "@/components/gallery-screen";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_DESCRIPTION } from "@/lib/site";

const PAGE = { title: "Galeria · Letraria", description: SITE_DESCRIPTION, path: "/app" };

export function generateMetadata(_: unknown, parent: ResolvingMetadata) {
  return pageMetadata(PAGE, parent);
}

export default function Page() {
  return <GalleryScreen />;
}
