// @vitest-environment node
import { getRewrittenUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { MOVED_PAGES } from "@/lib/redirects";
import { config, proxy } from "@/proxy";

const runsFor = (url: string) => unstable_doesMiddlewareMatch({ config, url });

describe("proxy", () => {
  // MOVED_PAGES tem todas as obras e formas (conferido em lib/moved-pages.test.ts).
  it.each(MOVED_PAGES)("deixa passar /app/%s", (slug) => {
    expect(runsFor(`/app/${slug}`)).toBe(false);
    expect(runsFor(`/app/${slug}.rsc`)).toBe(false);
  });

  it.each(["/", "/app", "/nao-existe", "/obras/mona-lisa.jpg", "/sitemap.xml"])("não roda em %s", (url) => {
    expect(runsFor(url)).toBe(false);
  });

  it.each(["/app/nao-existe", "/app/mona-lisa2", "/app/mona"])("manda %s para a tela 404", (url) => {
    expect(runsFor(url)).toBe(true);
    const response = proxy(new NextRequest(new URL(url, "https://letraria.test")));
    expect(getRewrittenUrl(response)).toBe("https://letraria.test/nao-encontrada/app");
  });
});
