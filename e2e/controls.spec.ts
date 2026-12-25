import { type Page, devices, expect, test } from "@playwright/test";
import { title } from "./fixtures";

const SCREENS = [
  { path: "/app/noite-estrelada", heading: "A Noite Estrelada" },
  { path: "/app/coracao", heading: "Coração" },
  { path: "/app/lirios", heading: "Lírios" },
  { path: "/app/buque", heading: "Buquê de flores" },
];

/** Menos que a introdução mais curta (6,5 s), com folga para o WebGL por software do CI. */
const BEFORE_END = 5000;

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];

/** Dois dedos que se afastam na vertical a partir de (x, y). */
const pinch = async (page: Page, x: number, y: number) => {
  const cdp = await page.context().newCDPSession(page);
  const fingers = (gap: number) => [
    { x, y: y - gap, id: 0 },
    { x, y: y + gap, id: 1 },
  ];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(30) });
  for (let gap = 40; gap <= 160; gap += 10) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(gap) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};

test.describe("no celular", () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  for (const { path, heading } of SCREENS) {
    test(`${heading}: dá para pausar por toque sem esperar a introdução`, async ({ page }) => {
      await page.goto(path);
      const pause = page.getByRole("button", { name: "Pausar animação" });
      await pause.tap({ timeout: BEFORE_END });
      await expect(pause).toHaveAttribute("aria-pressed", "true");
    });

    test(`${heading}: a pinça amplia a página`, async ({ page }) => {
      await page.goto(path);
      await expect(title(page, heading)).toBeVisible();
      await pinch(page, 200, 300);
      await expect.poll(() => page.evaluate(() => window.visualViewport!.scale)).toBeGreaterThan(1.3);
    });
  }

  test("a próxima obra abre por toque durante a introdução", async ({ page }) => {
    await page.goto("/app/noite-estrelada");
    await page.getByRole("link", { name: "Próxima obra: Os Girassóis" }).tap({ timeout: BEFORE_END });
    await expect(page).toHaveURL(/\/app\/girassois$/);
  });
});

test("sem a pintura, os controles continuam à mão, e tentar de novo leva o foco ao título", async ({ page }) => {
  await page.route("**/obras/noite-estrelada.jpg", (route) => route.abort());
  await page.goto("/app/noite-estrelada");
  await page.getByRole("button", { name: "Tentar de novo" }).press("Enter");
  await expect(title(page, "A Noite Estrelada")).toBeFocused();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
  await page.getByRole("link", { name: "Próxima obra: Os Girassóis" }).click();
  await expect(title(page, "Os Girassóis")).toBeVisible();
});

test("pelo teclado, o foco vai para o título de cada tela aberta por um link", async ({ page }) => {
  await page.goto("/app/noite-estrelada");
  await expect(title(page, "A Noite Estrelada")).toBeVisible();
  // Na primeira carga o foco fica com o navegador.
  await expect(title(page, "A Noite Estrelada")).not.toBeFocused();

  await page.getByRole("link", { name: "Próxima obra: Os Girassóis" }).press("Enter");
  await expect(title(page, "Os Girassóis")).toBeFocused();
  await page.getByRole("link", { name: "Obra anterior: A Noite Estrelada" }).press("Enter");
  await expect(title(page, "A Noite Estrelada")).toBeFocused();

  await page.getByRole("link", { name: "Galeria", exact: true }).press("Enter");
  await expect(title(page, "Letraria")).toBeFocused();
  await page.getByRole("link", { name: /Coração/ }).press("Enter");
  await expect(title(page, "Coração")).toBeFocused();
});
