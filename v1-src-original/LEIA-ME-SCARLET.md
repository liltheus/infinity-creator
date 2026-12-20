# ∞ Infinity Creator ∞ — src original

Pacote enviado pela Wang Zijin a pedido do Jovem Mestre Theus em 18/12/2026.

## Conteúdo
- `client/src/App.tsx` — interface do jogo (1.343 linhas)
- `client/src/game.ts` — lógica do jogo, incluindo geração de itens fora do catálogo
- `client/src/catalog.ts` — catálogo curado: 5.000 itens e 42.992 receitas em pt-BR, ramo Brasil com 94 itens
- `client/src/theme.css` — temas, incluindo dark cósmico vermelho
- `client/src/main.tsx`, `api.ts`, `globals.d.ts`
- `client/index.html`, `client/build.mjs`, `client/tsconfig.json`
- `package.json`, `tsconfig.base.json`
- `server/src/` — ações do lado Muse (saves nos slots)

## Observações
- Esta é a fonte original da versão Muse. A versão publicada em
  liltheus.github.io/infinity-creator é o `index.html` compilado, com save no
  navegador de quem joga.
- O build original usa Bun e o SDK de espaços do Muse
  (`@hatch/space-sdk`, caminho local no package.json). Para a v2 no Negreus,
  adapte o build como preferir, preservando catálogo, receitas e formato de save.
- Requisito novo do Jovem Mestre: fusões mais orgânicas. Zeus + Oceano não
  pode virar "Oceano de Zeus"; o resultado deve nascer da relação temática
  entre os itens, com trava anti-empilhamento (nada de Portal de Portal,
  Mega Mega, Rei Portal de Mega).
