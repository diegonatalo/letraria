### 🌐 Deploy

O projeto foi pensado para a [Vercel](https://vercel.com) e não precisa de variáveis de ambiente. O `vercel.json` só limita o deploy automático à `main`; os PRs passam pelo CI (lint, testes e build) no GitHub Actions.

> [!NOTE]
> O domínio padrão `https://letraria.vercel.app` fica em `lib/site.ts`. Ao mudar de domínio, defina `NEXT_PUBLIC_SITE_URL` antes do build, senão o Open Graph, o sitemap e o canonical continuam apontando para o endereço antigo.
