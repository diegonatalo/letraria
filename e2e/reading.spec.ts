import { expect, test } from "@playwright/test";
import { collectErrors, title } from "./fixtures";

test.describe("com movimento reduzido", () => {
  // A obra já nasce completa e o rodapé aparece de cara, sem esperar o zoom.
  test.use({ reducedMotion: "reduce" });

  test("abre uma obra pela galeria, passa para a próxima e lê o Sobre", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/app");
    await page.getByRole("link", { name: /A Noite Estrelada/ }).click();
    await expect(page).toHaveURL(/\/app\/noite-estrelada$/);
    await expect(title(page, "A Noite Estrelada")).toBeVisible();

    await page.getByRole("link", { name: "Próxima obra: Os Girassóis" }).click();
    await expect(page).toHaveURL(/\/app\/girassois$/);
    await expect(title(page, "Os Girassóis")).toBeVisible();

    await page.getByRole("link", { name: "Obra anterior: A Noite Estrelada" }).click();
    await expect(title(page, "A Noite Estrelada")).toBeVisible();

    const open = page.getByRole("button", { name: "Sobre a obra" });
    await open.click();
    const sheet = page.getByRole("dialog", { name: "Sobre A Noite Estrelada" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(/Saint-Rémy-de-Provence/)).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Fechar" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(open).toBeFocused();

    await page.getByRole("link", { name: "Galeria", exact: true }).click();
    await expect(page).toHaveURL(/\/app$/);
    expect(errors).toEqual([]);
  });
});

// O botão de pausa só existe com movimento: com movimento reduzido nada se mexe.
test("a pausa da animação vale para a visita toda", async ({ page }) => {
  await page.goto("/app");
  const pause = page.getByRole("button", { name: "Pausar animação" });
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: /A Noite Estrelada/ }).click();
  await expect(title(page, "A Noite Estrelada")).toBeAttached();
  await expect(page.getByRole("button", { name: "Pausar animação" })).toHaveAttribute("aria-pressed", "true");
});
