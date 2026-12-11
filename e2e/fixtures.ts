import type { Page } from "@playwright/test";

/** O `<h1>` da página, pelo texto. */
export const title = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });

/** Erros do console e exceções da página, para conferir no fim do teste. */
export const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
};

/** Respostas com erro (4xx/5xx) dos arquivos do próprio site, como as pinturas em `/obras`. */
export const collectFailedResponses = (page: Page) => {
  const failed: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  page.on("requestfailed", (request) => failed.push(`${request.failure()?.errorText} ${request.url()}`));
  return failed;
};
