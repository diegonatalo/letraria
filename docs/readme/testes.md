### 🧪 Testes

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
