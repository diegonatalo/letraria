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
