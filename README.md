<!-- Arquivo gerado pelo readme-kit. Não edite aqui: altere docs/readme/ e rode "readme-kit build". -->
<div align="center">

<img src="docs/assets/banner.svg" alt="Letraria: Obras e formas desenhadas com letras. Stack: Next.js 16, React 19, TypeScript 6, Tailwind CSS 4" width="100%" />

<a href="https://letraria.vercel.app"><img src="docs/assets/btn-demo.svg" alt="Abrir o app ↗" height="46" /></a>

[![CI](https://github.com/diegonatalo/letraria/actions/workflows/ci.yml/badge.svg)](https://github.com/diegonatalo/letraria/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![arte em canvas](https://img.shields.io/badge/arte_em_canvas-sem_bibliotecas-fcd34d?style=flat-square)
![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-16a34a?style=flat-square)

<a href="#demonstração">Demonstração</a> · <a href="#como-funciona">Como funciona</a> · <a href="#rodando-localmente">Rodando localmente</a> · <a href="#próximos-passos">Próximos passos</a>

<br />

<img src="docs/assets/shot-01.svg" alt="Galeria do Letraria: título LETRARIA em letras douradas e cartões com miniaturas em ASCII" width="100%" />

</div>

## Sobre

Arte ASCII colorida e animada: pinturas que se revelam com zoom, formas que se desenham e se preenchem com palavras de carinho.

**Stack:** Next.js 16 · React 19 · TypeScript 6 · Tailwind CSS 4 · arte em canvas · sem bibliotecas

## Destaques

- **Sem biblioteca de gráficos.** A pintura é desenhada na GPU com WebGL2 puro, o que mantém o zoom fluido; sem WebGL2, cai para o canvas 2D.
- **Respeita o movimento reduzido.** Com `prefers-reduced-motion`, as obras aparecem prontas, sem zoom nem desenho progressivo.
- **Onze obras em domínio público.** Com contexto, mensagem e curiosidade, e a fonte de cada arquivo em `lib/works.ts`.
- **Testado a cada PR.** Vitest e Testing Library; lint, testes e build no GitHub Actions.

## Funcionalidades

- **Galeria.** A galeria (`/app`) reúne as obras em cartões com miniaturas em ASCII, que cintilam ao passar o mouse; um clique abre a animação.
- **Onze obras clássicas.** Pinturas famosas viram texto colorido, com moldura dourada em ASCII. O zoom começa no centro e se afasta até mostrar a obra inteira.
- **Sobre a obra.** Um painel traz o contexto, a mensagem e uma curiosidade da obra, com o link do arquivo na Wikimedia Commons.
- **Coração de palavras.** Um contorno de coração se desenha e se preenche com "TE AMO", "CARINHO", "ABRAÇO" e outras palavras; pronto, ele pulsa.
- **Buquê de lírios.** Em `/app/lirios`, oito lírios em 3D crescem, se abrem um a um e balançam; o mouse ou o toque afasta as letras, que voltam com mola.
- **Buquê de flores.** Em `/app/buque`, cinco flores grandes se abrem uma a uma entre margaridas e folhas, com a animação dos lírios, mas sem o efeito do mouse.
- **Navegação entre obras.** Setas levam à obra anterior e à próxima. Pausa, tela cheia e "Repetir" ficam à mão; clicar na tela também repete, menos na pausa.

## Demonstração

<div align="center">

<img src="docs/assets/shot-02.svg" alt="A Noite Estrelada, de Van Gogh, desenhada com letras coloridas dentro de uma moldura dourada em ASCII" width="100%" />

<br />

<img src="docs/assets/shot-03.svg" alt="Buquê de flores em letras coloridas sobre fundo escuro" width="100%" />

</div>

## Como funciona

| Conceito | Regra |
|---|---|
| **Pixels viram letras** | A pintura é lida célula a célula. O brilho de cada trecho escolhe o caractere (`.,:;-=+*xo#%&@`) e a cor dele vem do próprio trecho, com um fundo mais escuro da mesma cor. |
| **Zoom** | O zoom parte de 16× e cai de forma suave até 1×, sempre centrado no meio da obra. |
| **Identidade visual** | Três cores: dourado (moldura e destaques), azul-noite (fundo) e rubi (coração), definidas em `app/globals.css`. Títulos em Fraunces e rótulos em JetBrains Mono, via `next/font`. |
| **Introdução** | Ao abrir uma obra, a moldura se desenha em diagonal, a pintura surge de dentro dela e só então o zoom começa. |
| **Moldura** | Quatro anéis de caracteres dourados (`#@`, `~o`, `=-`, `'.`), mais claros no canto superior esquerdo e mais escuros no inferior direito. |
| **Coração** | A forma vem da equação clássica do coração. As células de borda formam o contorno e o interior recebe as palavras, embaralhadas e deslocadas linha a linha. O preenchimento e o pulso seguem a distância ao centro, medida em relação à borda em cada direção, e por isso chegam juntos a todas as bordas. O miolo é bordô e a borda rosa-clara; o contorno sobe de baixo para cima com uma ponta de brilho e, a cada batimento, as letras se afastam um pouco do centro. |
| **Buquês** | Os lírios (vermelho, rosa, dourado, creme e vinho) são gerados como nuvem de pontos 3D; o mouse afasta as letras num raio de 80 px. O buquê de flores tem uma hortênsia azul, um girassol, uma rosa vermelha, uma tulipa roxa e um lírio branco numa cúpula, com margaridas pequenas de talos curtos no meio e folhas largas e serrilhadas. |

A pintura é desenhada na GPU com WebGL2 puro (`lib/gl-art.ts`), o que mantém o zoom fluido; a moldura dourada e as miniaturas usam `<canvas>` 2D. Se o navegador não tiver WebGL2, o desenho cai para o canvas 2D, mais pesado. Não há biblioteca de gráficos.

## Rodando localmente

Requer [Node.js](https://nodejs.org) 24 ou mais novo e [pnpm](https://pnpm.io).

```bash
git clone https://github.com/diegonatalo/letraria.git
cd letraria
pnpm install
pnpm dev     # http://localhost:3000
```

| Comando | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Gera o build de produção |
| `pnpm start` | Serve o build de produção |
| `pnpm lint` | Roda o ESLint |
| `pnpm test` | Roda os testes (Vitest) |
| `pnpm test:e2e` | Roda os testes de ponta a ponta (Playwright) |

### Testes

```bash
pnpm test
```

Usa [Vitest](https://vitest.dev). Os testes cobrem a lógica pura de `lib/` (easings e linha do tempo da animação, escolha do caractere pelo brilho, o gerador pseudoaleatório, o buffer de pontos, os buquês, a lista de obras e os redirecionamentos) e os componentes com Testing Library: carregamento e erro da imagem, tela cheia, painel "Sobre a obra", movimento reduzido, a pausa da chuva de letras e o relógio dos desenhos (abrir com a pausa ligada e voltar a uma tela já visitada). O desenho em si, no canvas e no WebGL, só é conferido no navegador, pelos testes de ponta a ponta (o jsdom não tem canvas).

Para reexecutar ao salvar: `pnpm test:watch`. Com cobertura: `pnpm test:coverage`.

Os testes de ponta a ponta usam [Playwright](https://playwright.dev), só no Chromium e contra o build de produção:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Eles conferem:

- cada página (a landing, a galeria, uma obra, o coração, os lírios e o buquê) com status 200, sem erros no console nem arquivos que falham;
- que a pintura grande da obra carrega e vira a arte ASCII, o redirecionamento dos endereços antigos e a 404 de uma obra que não existe;
- a leitura: abrir uma obra pela galeria, passar para a próxima e voltar, abrir e fechar o painel "Sobre a obra" (com o foco no lugar certo) e a pausa da animação valendo para a visita toda;
- as telas de desenho com a pausa ligada: já nascem prontas, com pixels desenhados de verdade e os controles clicáveis, e voltar a uma delas não recomeça a animação;
- no celular, os controles acionáveis por toque durante a introdução e o zoom por pinça; e, pelo teclado, o foco no título a cada troca de tela;
- a imagem de compartilhamento e o card grande em cada página;
- o [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1, níveis A e AA) na landing, na galeria, numa obra, no coração, nos dois buquês, no painel "Sobre a obra" e na 404, e essas telas a 320 px sem rolagem lateral.

## Estrutura

<details>
<summary>Ver a árvore de pastas</summary>

```text
app/
├── page.tsx                landing (página inicial)
├── app/page.tsx            galeria (/app)
├── app/[slug]/             uma página por obra (/app/noite-estrelada, ...); os endereços antigos redirecionam
├── app/coracao/            página do coração de palavras (também lirios/ e buque/)
├── layout.tsx              metadados, Open Graph e Twitter
├── opengraph-image.jpg     imagem de compartilhamento (1200×630, abaixo de 300 KB para o WhatsApp)
├── icon.svg                favicon
├── robots.ts               /robots.txt
└── sitemap.ts              /sitemap.xml
components/
├── landing/                 seções da landing (/)
├── gallery-screen.tsx       galeria com os cartões das obras e das formas
├── about-sheet.tsx          painel "Sobre a obra"
├── bouquet-canvas.tsx       canvas dos buquês de lírios e de flores
├── ascii-artwork.tsx        renderizador de qualquer pintura, com zoom, moldura e painel "Sobre a obra"
├── ascii-heart.tsx          contorno e preenchimento do coração
├── ascii-thumb.tsx          miniatura em ASCII dos cartões da galeria
├── ascii-logo.tsx           logotipo "LETRARIA" em caracteres
├── ascii-rain.tsx           chuva de letras do fundo da galeria
└── back-link.tsx            botão "← Galeria"
hooks/
├── use-drawing-screen.ts    relógio das telas de desenho: introdução, pausa, Pular e Repetir
├── use-focus-on-navigation.ts  foco no título ao trocar de tela
└── use-motion-paused.ts     "Pausar animação", valendo para a visita toda
lib/
├── ascii.ts                escala de caracteres e fonte compartilhadas
├── art-grid.ts             grade da pintura e da moldura, na proporção exata da obra
├── gl-art.ts                renderizador WebGL2 da pintura (shader + atlas de glifos)
├── heart.ts                curva do coração
├── page-metadata.ts        metadados das páginas com título próprio, com a imagem de compartilhamento da raiz
├── lily.ts, bloom.ts, …    nuvens de pontos 3D das flores dos buquês
├── density.ts              quantos pontos dos buquês cada tamanho de tela precisa
├── settled-bouquet.ts      balanço barato do buquê pronto, sem montar as flores de novo
├── glyph-sheet.ts          letras já desenhadas, copiadas para a imagem dos buquês
├── random.ts               gerador pseudoaleatório com semente (mulberry32)
├── site.ts                 endereço público, nome e descrição do site
└── works.ts                lista das obras (título, artista, ano, fonte e textos do painel "Sobre a obra")
proxy.ts                    404 para endereços que não existem sob /app
e2e/                        testes de ponta a ponta (Playwright) e a checagem do axe
public/obras/               imagens reduzidas e miniaturas das obras
docs/
├── readme/                 textos do README (readme-kit)
├── assets/                 banner e imagens do README, gerados pelo readme-kit
└── screenshots/            prints das telas usados no README
```

</details>

## Como adicionar uma nova obra

1. Baixe uma versão reduzida (de 1280 a 1920 px de largura) de uma obra em domínio público, por exemplo na [Wikimedia Commons](https://commons.wikimedia.org), e uma miniatura de 500 px.
2. Salve as duas em `public/obras/<slug>.jpg` e `public/obras/<slug>-thumb.jpg`.
3. Adicione a obra à lista `WORKS` em `lib/works.ts`, com a licença que a página do arquivo declara (`license`), o dia da consulta (`checkedAt`) e `about` contendo três textos, nesta ordem: contexto, mensagem e curiosidade. Confira os fatos em fontes confiáveis antes de escrever.
4. Inclua o slug em `MOVED_PAGES` (`lib/redirects.ts`) e no `matcher` do `proxy.ts`. Os testes acusam se faltar.

A página, a galeria, o painel "Sobre a obra", os metadados e o sitemap saem dessa lista.

## Deploy

O projeto foi pensado para a [Vercel](https://vercel.com) e não precisa de variáveis de ambiente. O `vercel.json` só limita o deploy automático à `main`; os PRs passam pelo CI (lint, testes e build) no GitHub Actions.

> [!NOTE]
> O domínio padrão `https://letraria.vercel.app` fica em `lib/site.ts`. Ao mudar de domínio, defina `NEXT_PUBLIC_SITE_URL` antes do build, senão o Open Graph, o sitemap e o canonical continuam apontando para o endereço antigo.

## Próximos passos

- [ ] Mais obras e formas na galeria.
- [ ] Gerar um `favicon.ico` para leitores antigos (hoje só existe o SVG).
- [ ] Testar o desempenho em celulares mais simples (o zoom agora roda na GPU, mas só foi medido em um computador).
- [ ] Testes do desenho no canvas e no WebGL (hoje os componentes são testados no jsdom, sem desenhar).

## Créditos e licença

- Obras em domínio público, em versões reduzidas da [Wikimedia Commons](https://commons.wikimedia.org). O link de cada arquivo de origem está em `lib/works.ts`.
  *A Noite Estrelada* e *Os Girassóis* (Van Gogh), *O Beijo* (Klimt), *A Grande Onda de Kanagawa* (Hokusai), *Moça com Brinco de Pérola* (Vermeer), *O Grito* (Munch), *Mona Lisa* (Leonardo da Vinci), *O Nascimento de Vênus* (Botticelli), *Impressão, nascer do sol* (Monet), *A Criação de Adão* (Michelangelo) e *O Caminhante sobre o Mar de Névoa* (Friedrich).
- O código foi escrito com apoio do Claude Code.
- Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE).

<br />

<div align="center">
<sub>Feito com 💛 para quem gosta de ver arte sendo escrita.<br />
© 2026 Diego Natalo · <a href="https://diegonatalo.dev">Portfólio</a> · <a href="https://www.linkedin.com/in/diegonatalo/">LinkedIn</a> · <a href="https://github.com/diegonatalo">GitHub</a></sub>
</div>
