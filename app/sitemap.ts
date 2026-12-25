import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { WORKS } from "@/lib/works";

export default function sitemap(): MetadataRoute.Sitemap {
  // Sem lastModified: a hora do pedido diria ao buscador que tudo mudou a cada visita.
  const routes = [
    "/",
    "/app",
    ...WORKS.map((w) => `/app/${w.slug}`),
    "/app/coracao",
    "/app/lirios",
    "/app/buque",
  ];
  return routes.map((route) => ({ url: `${SITE_URL}${route}` }));
}
