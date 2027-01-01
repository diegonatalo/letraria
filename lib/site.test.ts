import { afterEach, describe, expect, it, vi } from "vitest";

const siteUrl = async (value: string | undefined) => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
  vi.resetModules();
  return (await import("@/lib/site")).SITE_URL;
};

describe("SITE_URL", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("usa o endereço da variável, sem barra final", async () => {
    expect(await siteUrl("https://exemplo.com/")).toBe("https://exemplo.com");
  });

  it("com a variável ausente ou vazia, usa o endereço padrão", async () => {
    expect(await siteUrl(undefined)).toBe("https://letraria.vercel.app");
    expect(await siteUrl("")).toBe("https://letraria.vercel.app");
  });
});
