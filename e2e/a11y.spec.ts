import { expect, test } from "@playwright/test";
import { expectNoA11yViolations, expectNoHorizontalScroll } from "./axe";
import { title } from "./fixtures";

// O site só tem o tema escuro: um teste por tela basta.
const PAGES = [
  { path: "/", heading: /Obras-primas/ },
  { path: "/app", heading: "Letraria" },
  { path: "/app/noite-estrelada", heading: "A Noite Estrelada" },
  { path: "/app/coracao", heading: "Coração" },
  { path: "/app/lirios", heading: "Lírios" },
  { path: "/app/buque", heading: "Buquê de flores" },
  { path: "/app/nao-existe", heading: "404" },
];

test.describe("sem violações de acessibilidade", () => {
  // Com movimento reduzido as obras já nascem prontas.
  test.use({ reducedMotion: "reduce" });

  for (const { path, heading } of PAGES) {
    test(path, async ({ page }) => {
      await page.goto(path);
      await expect(title(page, heading)).toBeVisible();
      await expectNoA11yViolations(page);
    });
  }

  test("o painel Sobre a obra", async ({ page }) => {
    await page.goto("/app/noite-estrelada");
    await page.getByRole("button", { name: "Sobre a obra" }).click();
    await expect(page.getByRole("dialog", { name: "Sobre A Noite Estrelada" })).toBeVisible();
    await expectNoA11yViolations(page);
  });
});

// Reflow (WCAG 1.4.10): a 320 px (zoom de 400%) nenhuma tela rola para o lado.
test.describe("320×640 sem rolagem horizontal", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const { path, heading } of PAGES) {
    test(path, async ({ page }) => {
      await page.goto(path);
      await expect(title(page, heading)).toBeAttached();
      await expectNoHorizontalScroll(page);
    });
  }

  // A landing corta o que passa da borda em vez de rolar: a conferência acima não veria.
  test("o catálogo da landing mostra autor e ano inteiros", async ({ page }) => {
    await page.goto("/");
    const catalog = page.getByRole("list").filter({ has: page.getByRole("link", { name: /A Criação de Adão/ }) }).last();
    const { panelRight, textRight } = await catalog.evaluate((list) => {
      const range = document.createRange();
      const rights = [...list.querySelectorAll("a span:not([aria-hidden])")].map((span) => {
        range.selectNodeContents(span);
        return range.getBoundingClientRect().right;
      });
      return { panelRight: list.getBoundingClientRect().right, textRight: Math.max(...rights) };
    });
    expect(textRight).toBeLessThanOrEqual(panelRight + 0.5);
  });
});
