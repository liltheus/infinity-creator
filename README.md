# ∞ Infinity Creator ∞

*Created by Mlos*

Jogo de combinar elementos em português, 100% offline, jogável direto no navegador (PC e celular) e compilado em um único `index.html` autossuficiente.

## ▶️ Jogue agora

**https://liltheus.github.io/infinity-creator/**

Comece com Água, Fogo, Vento e Terra. Arraste um item sobre outro para fundir e descobrir novos elementos: são **5.000 itens** e **42.992 receitas** em português, incluindo um **ramo Brasil com 94 itens** (Amazônia, Feijoada, Capoeira, Carnaval, capitais, folclore...). Três slots de save isolados, salvos no seu navegador, com exportar/importar JSON.

## Versões

| Versão | O que é |
|---|---|
| **v2.2** (atual, jogável na raiz) | Dica Inteligente com ponte em 2 passos pro Ramo Brasil, rota acessível rumo à Nárnia, chips da dica prontos pra fundir |
| **v2.1** | Correções dos playtests: dica que funde de verdade, Pedra + Árvore = Machado, emojis corrigidos, acúmulos X+X, repulsão anti-sobreposição, prefixos legítimos |
| **v2** | Motor de fusões orgânicas, sons, partículas, zoom/pan, descoberta rápida, Desafio do Dia, Conquistas, Dica Inteligente |
| **v1** | Primeira versão: catálogo de 5.000 itens em português, ramo Brasil, 3 slots, temas (código original em [`v1-src-original/`](v1-src-original/)) |

Histórico completo em [CHANGELOG.md](CHANGELOG.md).

## Novidades da v2

- **Motor de Fusões Orgânicas + Trava Anti-Empilhamento (`src/organic.ts`):**
  - Pares fora das 42.992 receitas cruzam os domínios/temas reais dos itens e fazem ponte inteligente para o catálogo de 5.000 itens (ex.: `Zeus + Oceano -> Poseidon`, `Zeus + Fogo -> Prometeu`, `Zeus + Madeira -> Carvalho`).
  - Trava dura contra empilhamentos sem sentido (nunca mais gera *"Oceano de Zeus"* ou *"Portal de Portal de Rei Portal de Mega Madeira"*). Prefixos que existem de verdade são liberados: Rei da Noite, Portal, Megazord.
  - Quando dois itens não têm relação temática real, o jogo avisa de forma limpa sem inventar lixo.
- **Constelação Interativa (`src/components/ParticlesCanvas.tsx`):** fundo animado em `<canvas>` 2D com conexões entre partículas reagindo ao item arrastado.
- **Áudio Sintético Web Audio API (`src/sound.ts`):** 5 efeitos sonoros 100% offline + botão de mudo.
- **Canvas Infinito com Zoom & Pan:** roda do mouse / pinça para zoom (60%–170%), botão do meio / arrastar fundo / setas para câmera, caixa de seleção múltipla, `Ctrl+Z`, `Ctrl+C`/`Ctrl+V`, `Delete` e botão direito para apagar.
- **Arrastar direto da Coleção + Lixeira:** puxe itens da coleção direto para fundir em 1 movimento, alvo brilhando em dourado, e arraste chips de volta para a coleção para remover.
- **Modo Descoberta Rápida:** aura giratória + badge `✨ Novo` / `🌟 Único` sem travar o ritmo (opção Tela Cheia nas configurações).
- **Coleção Turbinada + Extras:** filtro *Só Únicos*, *Ocultar/Restaurar*, 5 ordenações + inverter, **Desafio do Dia 100% offline**, **Conquistas 🏆** e **Dica Inteligente 💡** (com modo Priorizar Ramo Brasil 🇧🇷).
- **Compatibilidade total com saves v1:** mesmos 3 slots no `localStorage` (`infinity-creator-slot-1/2/3`) + exportar/importar JSON.

## Estrutura do repositório

- `index.html` — build único jogável (v2.2), servido pelo GitHub Pages
- `src/` — código-fonte atual (v2.x): `catalog.ts` (5.000 itens), `organic.ts` (fusões orgânicas), `game.ts`, `App.tsx`, componentes, som e storage
- `scripts/` — testes automatizados do motor orgânico
- `index.dev.html` — página de entrada do Vite para desenvolvimento (o `index.html` da raiz é o build publicado)
- `v1-src-original/` — código-fonte original da v1, como nasceu
- `CHANGELOG.md` — histórico de desenvolvimento, versão por versão

## Como rodar e compilar

```bash
npm install
cp index.dev.html index.html   # entrada do Vite (guarde o build publicado antes, se quiser)
npm run dev                   # desenvolvimento local
npm run test:organic          # valida o motor de fusões orgânicas
npm run build                 # gera dist/index.html único autossuficiente
npm run preview               # testa o build final localmente
```

## Créditos e Licença

- Catálogo adaptado do dataset comunitário [InfiniteCraftWiki](https://github.com/expitau/InfiniteCraftWiki) (MIT), inspirado no *Infinite Craft* de Neal Agarwal.
- Ramo Brasil, motor de fusões orgânicas, interface e engenharia: **Mlos** (em parceria com Wang Zijin e Scarlet).
- Licença MIT — veja [LICENSE](LICENSE).

*Created by Mlos*
