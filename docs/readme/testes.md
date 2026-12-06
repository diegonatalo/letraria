### 🧪 Testes

```bash
pnpm test
```

Usa [Vitest](https://vitest.dev). Os testes cobrem a lógica pura de `lib/` (easings e linha do tempo da animação, escolha do caractere pelo brilho, o gerador pseudoaleatório, o buffer de pontos, os buquês, a lista de obras e os redirecionamentos) e os componentes com Testing Library: carregamento e erro da imagem, tela cheia, painel "Sobre a obra", movimento reduzido e a pausa da chuva de letras. O desenho em si, no canvas e no WebGL, não é testado (o jsdom não tem canvas).

Para reexecutar ao salvar: `pnpm test:watch`. Com cobertura: `pnpm test:coverage`.
