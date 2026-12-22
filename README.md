# ∞ Infinity Creator ∞ v2.6

*Created by Mlos*

Jogo de combinar elementos em português, 100% offline, jogável direto no navegador (PC e celular) e compilado em um único `index.html` autossuficiente.

## Novidades da v2.6 (Append-Only `10.050`, Operadores Espelho & Auditoria v2.5)

- **10.050 itens (IDs `0..10002` 100% preservados + 47 novos append-only `10003..10049`):** inspirados no Infinite Craft original, liderados por **`Super Saiyajin 4`**, cadeia `SSJ → SSJ2 → SSJ3 → SSJ4 → Deus → Blue → Instinto Superior`, *Vegeta, Gogeta ↔ Vegito, Sasuke, Itachi, Kurama, Hokage, Luffy, Zoro, Rei dos Piratas, Saitama, Gojo Satoru, Sukuna, Tanjiro, Sung Jin-Woo, Steve, Herobrine, Dragão do Fim, Link, Master Chief, Geralt de Rívia, Sans, Voldemort, Exodia, GigaChad, ChatGPT, Doom Slayer* e 8 arquétipos humanos.
- **377 fusões direcionais (`A → B ≠ B → A`):** +5 pares espelho (`Goku ↔ Vegeta`, `Humano ↔ Tesouro`, `Humano ↔ Céu Limpo`, `Humano ↔ Tempo` e `Amor ↔ Humano`).
- **Auditoria v2.5 limpa:** E2E multiplataforma (Windows/Linux/macOS + `CHROME_PATH`), busca filtrada mostrando `filtrados / total` (`0 / N`), `Brasa` com emoji `☄️` (diferente de `Lava 🌋`) e comentários internos atualizados para `10.050`. *(Obs.: pequena diferença de ~3 kB no build entre Windows e Linux/VM é normal por CRLF/bundler.)*

## Base da v2.5 (Operadores, Limpeza de Hubs & Fixes do Playtest ao Vivo)

- **10.003 itens preservados (`0..10002`):** compatibilidade total com saves v1–v2.4.
- **Operadores & quebra de hubs-sumidouro:** fim do vazamento de categoria secundária no motor orgânico (`Humano` não vaza mais `"cidade"`), 17 novas regras de operador `Humano` (*Piloto, Chef, Lenhador, Pescador, Marinheiro, Ferreiro, Cientista, Bombeiro, Domador, Gaúcho, Bandeirante, Curupira, Naruto, Goku*...), operadores de *Céu/Espaço/Ovo*, 4 novos `X+X` (*Muralha→Castelo→Fortaleza, Ninja→Seita, Lente→Binóculos*) e overrides `Peixe+Espada=Peixe-Espada` / `Árvore+Churrasco=Fogueira`.
- **Fixes reais de UI/UX & Mobile:** toast contido abaixo do Desafio do Dia, banner concluído em verde, contagem exata de passos (`-1` por fusão), barra inferior mobile em 2 linhas (`390×844`), `Organizar em grade` com largura dinâmica por chip, spawn limitado à área visível, botão `🔄 Inverter!` funcional na pílula `Última:`, ingredientes clicáveis nos detalhes, conquista `Mesa Lotada` persistente (`maxBoard`), busca sem duplo `×`, faixa de categorias sem corte, `Ocultos` abrindo detalhes e temas sem truncamento nas Configurações.

## Base da v2.4 Final (Curadoria Potente + Blocos P1, P2 e P3)

- **10.003 itens (IDs `0..9999` 100% preservados + 3 novos append-only):** *Buraco Branco (`10000`)*, *Minato Namikaze (`10001`)* e *Goku (`10002`)* — compatibilidade total com saves v1, v2, v2.2 e v2.3.
- **367 fusões direcionais (`A → B ≠ B → A`):** mais que o dobro da v2.3 (`174` → `367`), com aviso sutil de *Par Espelho disponível ao inverter*.
- **515 receitas simétricas artesanais + 30 evoluções naturais `X + X`:** resolve `noMatch` plausíveis (`Tempestade+Pântano`, `Coral+Algas`, `Parede+Parede`, `Raio+Areia`, `Amazônia+Chuva`, `Dragão+Castelo`, `Qi+Gelo`, `Rio+Rio`, `Cidade+Cidade`, `Humano+Humano`, `Espada+Espada`) e eleva `multiInNew` de `15` → `138`.
- **UX rápido & 6 bugs de UI corrigidos:** pílula clicável *Última fusão*, streak pessoal (`🔥 Xd`) + passos mínimos no Desafio do Dia (100% offline), faixa rápida de categorias em 1 clique, placeholder `"Buscar… (Ctrl+F)"`, botão *Abrir coleção* centralizado sem corte, seta de ordenação coerente por modo, `"Revelar 2º item"` persistente, alto contraste nas Configurações e Conquistas separando *Em andamento* vs *Desbloqueadas*.
- **0 fallbacks de domínio e 0 fallbacks aleatórios:** 30 `INGREDIENT_ALIASES` resolvem todos os 133 ingredientes ausentes dos módulos lexicais (`4.453` diretas + `540` lexicais).
- **Build único `dist/index.html`:** `1.455,89 kB` (`470,01 kB` gzip / `1.455.886` bytes).

## Base da v2.3 (mantida e aprimorada)

- **Catálogo dobrado e curado (5.000 → 10.000 itens exatos, zero matriz cartesiana):** 17 módulos lexicais curados em `scripts/lexicon_v23/*.mjs`, preservando os IDs `0..4999` (*append-only*) para total compatibilidade com saves v1/v2. Sufixo máximo `"de Jade"` (15), zero erros de concordância de gênero e zero `"Mega X"` não canônico.
- **Alocador topológico 100% semântico:** `4.386` receitas primárias diretas + `608` fallbacks semânticos de domínio — **0 fallbacks aleatórios** e **0 ciclos desconectados**.
- **🥋 Novo Ramo Murim & Cultivo (`364` primários + multi-categorias):** *Qi, Yang, Dantian, Cultivo, Cultivador, Murim, Dao, Seita, Nuvem Voadora, Tribulação Celestial, Dragão do Equilíbrio, Harmonia Dracônica, Rei Dragão dos Mares, Dragão da Tempestade, Trovão do Dragão, Dragão de Jade, Shaolin, Wudang, Monte Hua* e muito mais.
- **🇧🇷 Ramo Brasil expandido (`901` primários + multi-categorias):** cidades, estados, serras, praias, pratos, folclore, música, fauna, flora e história do Brasil.
- **➡️ Fusão Direcional (`A → B ≠ B → A`, `174` triplas):** o item arrastado é o agente/ação e o alvo é a base. Feedback visual `A → B` ao arrastar sobre um alvo, registro de ordem na tela de detalhes e toast especial *🔄 Par Espelho!* ao descobrir os dois sentidos.
- **Custos exatos Dijkstra no grafo efetivo:** `Vida = 5`, `Animal = 6`, `Cobra = 4`, `Peixe = 4`, `Abelha = 4`, `Cachorro = 6`, `Gato = 6`, `Tribulação Celestial = 8`.
- **🏆 50 Conquistas agrupadas:** abas *Escala*, *Brasil*, *Murim*, *Direcional*, *Temas* e *Maestria*.
- **🎯 Dica Inteligente em 3 modos:** *Geral*, *🇧🇷 Brasil* e *🎯 Desafio do Dia* (BFS exato com passos restantes e botão *💡 Dica* no banner).
- **Multi-categorias (`cats[]`):** `1.033` vínculos extras (ex.: *Feijoada* em Brasil + Comida; *Amazônia* em Brasil + Natureza + Lugares; *Dragão* em Sobrenatural + Animais + Murim).
- **Revisão da base `0..4999` & emojis:** `Lavrador (1843)` separado do novo `Cultivador` Murim, ~30 traduções/emojis corrigidos sem mudar índice, zero `U+1F32B`/`U+1F6D0` e `⚙️` reduzido de `358` → **`2`**.
- **Correção anti-empilhamento (`noMatch` bounce) + Teste E2E real no Chrome (`scripts/test_e2e_ui.mjs`).**

## Como rodar, testar e compilar

```bash
npm install
npm run dev          # desenvolvimento local
npm run test:organic # valida catálogo (10k, Dijkstra/BFS, sufixos, emojis, concordância, custos e 50 conquistas)
npm run build        # gera dist/index.html único autossuficiente
npm run preview      # sobe prévia local em http://127.0.0.1:4173/
npm run test:e2e     # roda 6 testes E2E reais no Chrome/Edge (drag, A→B, Par Espelho, bounce, zoom, dicas e conquistas)
```

## Créditos e Licença

- Catálogo base adaptado do dataset comunitário [InfiniteCraftWiki](https://github.com/expitau/InfiniteCraftWiki) (MIT), inspirado no *Infinite Craft* de Neal Agarwal.
- Expansão v2.3/v2.4 curada, Ramo Brasil, Ramo Murim & Cultivo, fusão direcional, motor orgânico, interface, testes e engenharia: **Mlos** (em parceria com Wang Zijin e Scarlet).

*Created by Mlos*
