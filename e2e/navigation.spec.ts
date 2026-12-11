import { expect, test } from "@playwright/test";
import { collectErrors, collectFailedResponses, title } from "./fixtures";

// Uma obra de exemplo para a rota dinâmica /app/[slug], e as três formas.
const PAGES = [
  { path: "/", heading: /Obras-primas/ },
  { path: "/app", heading: "Letraria" },
  { path: "/app/noite-estrelada", heading: "A Noite Estrelada" },
  { path: "/app/coracao", heading: "Coração" },
  { path: "/app/lirios", heading: "Lírios" },
  { path: "/app/buque", heading: "Buquê de flores" },
];

for (const { path, heading } of PAGES) {
  test(`abre ${path} sem erros no console`, async ({ page }) => {
    const errors = collectErrors(page);
    const failed = collectFailedResponses(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(title(page, heading)).toBeAttached();
    // espera a rede parar: as pinturas (JPG de até 1 MB) e os chunks carregam depois do HTML
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
    expect(failed).toEqual([]);
  });
}

test("a pintura grande da obra carrega e vira a arte ASCII", async ({ page }) => {
  const painting = page.waitForResponse((r) => r.url().includes("/obras/o-beijo.jpg"));
  await page.goto("/app/o-beijo");
  expect((await painting).status()).toBe(200);
  await expect(page.getByText("carregando a pintura…")).toBeHidden();
  await expect(page.getByText("Não foi possível carregar a pintura.")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "O Beijo em arte ASCII animada" })).toBeVisible();
});

test("o endereço antigo na raiz redireciona para /app", async ({ page }) => {
  await page.goto("/girassois");
  await expect(page).toHaveURL(/\/app\/girassois$/);
  await expect(title(page, "Os Girassóis")).toBeAttached();
});

// sem conferir o console: o Chromium registra a própria resposta 404 como erro
test("uma obra que não existe dá 404 e leva de volta à galeria", async ({ page }) => {
  const response = await page.goto("/app/nao-existe");
  expect(response?.status()).toBe(404);
  await expect(title(page, "404")).toBeVisible();
  await expect(page.getByText("Essa página se perdeu entre as letras.")).toBeVisible();
  await page.getByRole("link", { name: "← Galeria" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(title(page, "Letraria")).toBeVisible();
});

test("a 404 de um endereço qualquer", async ({ page }) => {
  const response = await page.goto("/nao-existe");
  expect(response?.status()).toBe(404);
  await expect(title(page, "404")).toBeVisible();
});
