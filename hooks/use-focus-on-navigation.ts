import { type RefObject, useEffect } from "react";

let firstScreen = true;

/** Se a tela atual é a que o navegador carregou (link direto, recarregar), e não uma troca de tela no app. */
const isPageLoad = () => {
  const [entry] = performance.getEntriesByType?.("navigation") ?? [];
  const first = firstScreen;
  firstScreen = false;
  return first && !!entry && new URL(entry.name).pathname === window.location.pathname;
};

/**
 * Leva o foco ao título quando a pessoa chega à tela por um link do app: o link que ela acionou
 * sumiu, e sem isto o foco cairia no `<body>`. Na primeira carga da página o foco fica com o
 * navegador, e um foco que já está nesta tela (o painel "Sobre" que ficou aberto) não é tirado.
 */
export const useFocusOnNavigation = (titleRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    if (isPageLoad()) return;
    const title = titleRef.current;
    if (title?.closest("main")?.contains(document.activeElement)) return;
    title?.focus({ preventScroll: true });
  }, [titleRef]);
};
