import { type NextRequest, NextResponse } from "next/server";

// Um endereço que não existe sob /app (ex.: /app/obra-antiga) sai com status 404 já no primeiro pedido.
// Com cacheComponents, o notFound() da página roda depois que a resposta começou, e ela sairia com 200.
// Reescrito para um caminho sem rota, o Next devolve a mesma tela 404, com o status certo.
export const proxy = (request: NextRequest) => NextResponse.rewrite(new URL("/nao-encontrada/app", request.url));

// O matcher precisa ser um texto fixo. As telas que existem ficam de fora, para continuarem saindo
// direto do cache (com ou sem o sufixo `.rsc` das navegações); `proxy.test.ts` confere que a lista bate com a galeria.
export const config = {
  matcher:
    "/app/:slug((?!(?:noite-estrelada|girassois|o-beijo|a-grande-onda|moca-com-brinco-de-perola|o-grito|mona-lisa|o-nascimento-de-venus|impressao-nascer-do-sol|a-criacao-de-adao|o-caminhante-sobre-o-mar-de-nevoa|coracao|lirios|buque)(?:\\.|$))[^/]+)",
};
