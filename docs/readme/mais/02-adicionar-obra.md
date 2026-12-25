### 🖼️ Como adicionar uma nova obra

1. Baixe uma versão reduzida (de 1280 a 1920 px de largura) de uma obra em domínio público, por exemplo na [Wikimedia Commons](https://commons.wikimedia.org), e uma miniatura de 500 px.
2. Salve as duas em `public/obras/<slug>.jpg` e `public/obras/<slug>-thumb.jpg`.
3. Adicione a obra à lista `WORKS` em `lib/works.ts`, com a licença que a página do arquivo declara (`license`), o dia da consulta (`checkedAt`) e `about` contendo três textos, nesta ordem: contexto, mensagem e curiosidade. Confira os fatos em fontes confiáveis antes de escrever.
4. Inclua o slug em `MOVED_PAGES` (`lib/redirects.ts`) e no `matcher` do `proxy.ts`. Os testes acusam se faltar.

A página, a galeria, o painel "Sobre a obra", os metadados e o sitemap saem dessa lista.
