import { expect, test, type Page } from "@playwright/test";
import { title } from "./fixtures";

// As três telas de desenho: a pintura (WebGL ou canvas 2D), o coração e os buquês (o mesmo componente).
const SCREENS = [
  { heading: "A Noite Estrelada", canvas: "A Noite Estrelada em arte ASCII animada", replay: "Repetir o zoom" },
  { heading: "Coração", canvas: /^Um coração desenhado/, replay: "Repetir" },
  { heading: "Lírios", canvas: /^Um buquê de lírios/, replay: "Repetir" },
  { heading: "Buquê de flores", canvas: /^Um buquê de hortênsia/, replay: "Repetir" },
];

/**
 * Parte (0 a 1) dos pixels acesos no miolo do desenho, como a pessoa vê: o print pega o canvas 2D e
 * o WebGL, e o recorte deixa de fora o "← Galeria" e, na pintura, a moldura. Uma tela vazia dá 0.
 */
const litPixels = async (page: Page, canvas: string | RegExp) => {
  const box = (await page.getByRole("img", { name: canvas }).boundingBox())!;
  const png = await page.screenshot({
    animations: "disabled", // leva ao fim o fade de entrada da página
    clip: { x: box.x + box.width / 4, y: box.y + box.height / 4, width: box.width / 2, height: box.height / 2 },
  });
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    let lit = 0;
    for (let i = 0; i < data.length; i += 4) if (Math.max(data[i], data[i + 1], data[i + 2]) > 60) lit++;
    return lit / (data.length / 4);
  }, png.toString("base64"));
};

const DRAWN = 0.05;

const openFromGallery = async (page: Page, heading: string) => {
  await page.getByRole("link", { name: new RegExp(heading) }).click();
  await expect(title(page, heading)).toBeAttached();
};

/** Só existe durante a introdução. */
const skipButton = (page: Page) => page.getByRole("button", { name: "Pular a introdução" });

const pauseButton = (page: Page) => page.getByRole("button", { name: "Pausar animação" });

for (const { heading, canvas, replay } of SCREENS) {
  test(`${heading}: aberta com a pausa ligada, já nasce pronta e com os controles`, async ({ page }) => {
    await page.goto("/app");
    await pauseButton(page).click();
    await openFromGallery(page, heading);

    await expect.poll(() => litPixels(page, canvas)).toBeGreaterThan(DRAWN);
    await expect(skipButton(page)).toHaveCount(0);

    await expect(pauseButton(page)).toHaveAttribute("aria-pressed", "true");
    await pauseButton(page).click();
    await expect(pauseButton(page)).toHaveAttribute("aria-pressed", "false");
    await expect(skipButton(page)).toHaveCount(0);
    expect(await litPixels(page, canvas)).toBeGreaterThan(DRAWN);

    // Repetir recomeça a animação: dá para pular de novo.
    await page.getByRole("button", { name: replay }).click();
    await expect(skipButton(page)).toBeAttached();
  });
}

for (const { heading, canvas } of SCREENS) {
  test(`${heading}: voltar à tela não recomeça a animação`, async ({ page }) => {
    await page.goto("/app");
    await openFromGallery(page, heading);
    await skipButton(page).press("Enter");
    await expect.poll(() => litPixels(page, canvas)).toBeGreaterThan(DRAWN);

    await page.getByRole("link", { name: "Galeria", exact: true }).click();
    await expect(title(page, "Letraria")).toBeVisible();
    await openFromGallery(page, heading);
    // Sem esperar: recomeçando, o desenho ainda estaria vazio.
    expect(await litPixels(page, canvas)).toBeGreaterThan(DRAWN);
  });
}

test("pausar na galeria depois de sair no meio da introdução: a obra volta pronta e com os controles", async ({ page }) => {
  await page.goto("/app");
  await openFromGallery(page, "Coração");
  await page.getByRole("link", { name: "Galeria", exact: true }).click();
  await expect(title(page, "Letraria")).toBeVisible();
  await pauseButton(page).click();
  await openFromGallery(page, "Coração");

  await expect.poll(() => litPixels(page, /^Um coração desenhado/)).toBeGreaterThan(DRAWN);
  await expect(skipButton(page)).toHaveCount(0);
});

test("girar o celular com a pausa ligada não apaga a chuva do fundo da galeria", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 800 });
  await page.goto("/app");
  // A chuva é o canvas decorativo de fundo, o primeiro da galeria: parte dos pixels com letra, em toda a largura.
  const rain = () =>
    page
      .locator("canvas")
      .first()
      .evaluate((canvas: HTMLCanvasElement) => {
        const half = Math.floor(canvas.width / 2);
        const lit = (x: number) => {
          const { data } = canvas.getContext("2d")!.getImageData(x, 0, half, canvas.height);
          let n = 0;
          for (let i = 0; i < data.length; i += 4) if (data[i] > 60) n++;
          return n / (data.length / 4);
        };
        return { width: canvas.width, lit: Math.min(lit(0), lit(half)) };
      });
  await expect.poll(async () => (await rain()).lit).toBeGreaterThan(0.005);
  await pauseButton(page).click();

  await page.setViewportSize({ width: 800, height: 412 });
  await expect.poll(async () => (await rain()).width).toBe(800);
  expect((await rain()).lit).toBeGreaterThan(0.002);
});
