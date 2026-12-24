# Changelog — ∞ Infinity Creator ∞

*Created by Mlos*

Histórico de desenvolvimento, tudo em 18/12/2026, a partir do hábito de jogar Infinite Craft e da ideia de ter uma versão própria, em português, com ramo Brasil.

## v3.0 (r2) — 50.000 itens, Rodada de Curadoria r2 (Auditoria Wang Zijin), IBGE & Receitas Reais ICW

- **Regra inviolável mantida:** índices `0..10099` 100% preservados (*append-only*); `39.900` novos itens (`10100..49999` → **`50.000` itens exatos**), single-file gzip (`600,1 KB`, round-trip `~28 ms`) e grafo CSR `TypedArray` (BFS `50.000/50.000` em `~2,5 ms`).
- **269/269 (100%) receitas autorais artesanais** com hard assert no compilador (corrigidos os 80 itens que caíam em fallback, incluindo os 70 conceitos profundos de Mundo Murim, *Baldur's Gate 3*, *Pick Me Up*, *Espada do Deus Demônio*, *Espada da Flor de Ameixa*, *Chama Divina*, *Lança Celestial*, *Absolute Sword Sense*, *Gu da Primavera e Outono*, *I Shall Seal the Heavens* e *Sistema de Cultivo*).
- **Dead ends dos novos reduzidos de `83,8%` → `36,0%`** (`14.364/39.900`, abaixo dos `43,68%` da base!) via árvore larga, `109` receitas bônus reais do InfiniteCraftWiki e `4.834` pontes temáticas de 2ª rota dentro do mesmo grupo (`93.954` receitas totais no grafo).
- **100% dos municípios brasileiros com UF real (IBGE):** cruzamento oficial com `5.571` municípios (`776` `wikidata-state` + `2.372` `state-chain`, zero cidade BR sem estado).
- **Receitas sem `anchor` absurdo e zero fallbacks aleatórios:** substituído por `icw-real` (`469` primárias de `dat-1..10.json`), `wikidata-work` (`87`), `wikidata-country` (`5.853`), `subtype-keyword` (`1.752`), `country-chain` (`13.606`) e `subtype-chain` (`14.716`).
- **Reequilíbrio & limpeza (959 ruídos filtrados):** `0` códigos `NGC`/`IC`, `0` `Soneto N`, `0` `PAT`/`DOP`/`IGP`, binômios latinos limpos, `plants_trees` expandida com flora migrada e lista curada BR/mundial (`natureza` primária de `4` → **`390`**), `18` artes marciais migradas para **`murim`** (`392` primários / `1.667` multi-cat — `Caratê`, `Jiu-Jitsu`, `Kendô`, `Pancrácio`, `Judô paralímpico`), teto de `Castelo` em `landmarks` (`333/2.370`) e traduções PT-BR/88 constelações.
- **ICW (MIT) limpo em PT-BR:** `2.812` itens (`7,0%` — `194` allowlist traduzida + `2.618` `ICW ∩ Wikidata`, teto limpo sem injetar substantivos soltos em inglês ou word-salad) + **`578` receitas reais** do InfiniteCraftWiki (`469` primárias + `109` bônus).
- **0 duplicados por `dedupeKey`** (sem pontuação/hífens), **emojis semânticos por palavra-chave/subtipo**, **Desafio do Dia curado** (365 datas só com itens reconhecíveis), **build reprodutível** (`.gitignore` + `@source` Tailwind v4 + `esbuild` em `devDependencies`), **docs/PWA v3.0** (`manifest.webmanifest`, `sw.js` `infinity-creator-v3.0`, `index.html`) e novos testes **`PASS 16..20`**.

## v2.7 — Cultura Pop, Pontes Intuitivas, Dica Bússola, Caça Livre, Árvore, Segredos, Raridade & PWA Offline

- **Regra inviolável mantida:** índices `0..10049` 100% preservados; **50 novos itens append-only (`10050..10099` → `10.100` itens totais, saves v1–v2.6 intactos!)**.
- **Luffy Duplo (decisão explícita do Matheus):** removida a colisão antiga de `Pirata + Borracha = One Piece`; agora **`Borracha + Macaco = Luffy`** **E** **`Pirata + Borracha = Luffy`** (nos dois sentidos!), enquanto `One Piece` abre por `Pirata + Tesouro`, `Pirata + Anime` e `Luffy + Navio/Oceano/Mapa`.
- **Pontes Intuitivas (custos verificados no validador):** `Ar (5)`, `Seiva (5)`, `Borracha (6)`, `Macaco (5)`, `Pirata (5)`, `Tempo (5)`, `Magia (5)`, `Qi (6)`, `Anime (6)`, `Desenho Animado (6)`, `Série (7)` + `Rato + Eletricidade = Pikachu`, `Coelho + Cenoura = Pernalonga` e desobstrução das pontes `in=1` pesadas do Brasil (*Sertão, São Paulo, Feijão, Mata Atlântica, Rio de Janeiro, Bahia, Minas Gerais*).
- **50 novos itens (Animes, Desenhos Clássicos/BR & Séries):**
  - **Mídia (`10050..10051`):** *Série, Desenho Animado*.
  - **Animes (`10052..10069`):** *Saiyajin, Oozaru, Cell, Sanji, Nami, Chopper, Ichigo, Eren Yeager, Levi Ackerman, Gon, Killua, Light Yagami, Ryuk, Edward Elric, Guts, Seiya, Denji, Jiraiya*.
  - **Desenhos (`10070..10084`):** *Ben 10, Aang, Hora de Aventura, Finn e Jake, Os Simpsons, Homer Simpson, Rick e Morty, Gravity Falls, Apenas um Show, Coragem, o Cão Covarde, Meninas Superpoderosas, Padrinhos Mágicos, Jovens Titãs, Mônica, Pato Donald*.
  - **Séries (`10085..10099`):** *Chaves, Chapolin, Seu Madruga, Todo Mundo Odeia o Chris, Supernatural, The Boys, Homelander, Walter White, La Casa de Papel, Peaky Blinders, Arcane, Wandinha, Jon Snow, Eleven, Deku*.
- **+14 Crossovers Direcionais (`377` → `405` triplas direcionais!):** *Goku ↔ Macaco (Oozaru / SSJ4)*, *Professor ↔ Química (Walter White / Breaking Bad)*, *Criança ↔ Relógio (Ben 10 / Viajante do Tempo)*, *Criança ↔ Barril (Chaves / Seu Madruga)*, *Humano ↔ Caderno (Light Yagami / Death Note)*, *Motosserra ↔ Demônio (Chainsaw Man / Denji)*, *Super-Herói ↔ Vilão (The Boys / Homelander)*, *Goku ↔ Naruto*, *Goku ↔ Saitama*, *Goku ↔ Luffy*, *Goku ↔ Superman*, *Luffy ↔ Naruto*, *Batman ↔ Homem-Aranha*, *Chaves ↔ Chapolin*.
- **UI & Gameplay:** Contador de Segredos e selo `⇄` na coleção + filtro rápido `🎬 Pop`; Árvore de Receitas (2 níveis + seção *Usado em*) no `ItemDetailModal`; **Dica Bússola** em 8 modos com BFS temático; **Modo Caça Livre** alternando na pílula compacta do topo (nunca empurra o toast); **Som por Raridade** (`Comum/Épico/Lendário`) e `playMirror()` no Web Audio (0 KB).
- **PWA Offline compatível com single-file:** `public/manifest.webmanifest`, `public/sw.js` (network-first HTML, cache-first assets, sem tocar em `localStorage`), ícones `icon.svg`, `icon-192.png` e `icon-512.png`, botão *Instalar* nas Configurações e registro seguro apenas em HTTP(S)/localhost.
- **Testes:** `PASS 13` (regressão de intuição dos playtests + todos os novos sistemas), limites de custo das pontes em `validate_catalog.ts` e `E2E PASS 9` (9/9 testes no Chrome headless).

## v2.6 — Clássicos Infinite Craft (Append-Only `10.050`), Operadores Espelho & Limpeza das 5 Divergências

- **Regra inviolável mantida:** índices `0..10002` 100% preservados; **47 novos itens append-only (`10003..10049` → `10.050` itens totais, saves v1–v2.5 intactos!)**.
- **47 novos ícones inspirados no Infinite Craft original (`BONUS_ITEMS_V24`):**
  - **Dragon Ball / Saiyajin (`10003..10015`):** *Super Saiyajin 2, Super Saiyajin 3, **Super Saiyajin 4** (`10005`), Super Saiyajin Deus, Super Saiyajin Blue, Instinto Superior, Vegeta, Piccolo, Freeza, Majin Boo, Broly, Gogeta, Vegito* (+ cadeia `X+X`: `SSJ → SSJ2 → SSJ3 → SSJ4` e par espelho `Goku ↔ Vegeta = Gogeta / Vegito`).
  - **Naruto, One Piece, Anime & Solo Leveling (`10016..10029`):** *Sasuke, Kakashi, Itachi, Madara, Kurama, Hokage, Luffy, Zoro, Rei dos Piratas, Saitama, Gojo Satoru, Sukuna, Tanjiro, Sung Jin-Woo*.
  - **Games, Fantasia & Cultura Pop (`10030..10041`):** *Steve, Herobrine, Dragão do Fim, Link, Master Chief, Geralt de Rívia, Sans, Voldemort, Exodia, GigaChad, ChatGPT, Doom Slayer*.
  - **Operadores & Arquétipos Humanos (`10042..10049`):** *Caçador de Tesouros, Sonhador, Viajante do Tempo, Casal, Alma Gêmea, Milionário, Explorador, Historiador*.
- **4 novos Pares Espelho de Operadores Humanos (`367` → `377` direcionais!):**
  - `Humano ↔ Tesouro` (*Caçador de Tesouros* / *Rico*)
  - `Humano ↔ Céu Limpo` (*Sonhador* / *Astrônomo*)
  - `Humano ↔ Tempo` (*Viajante do Tempo* / *Ancião*)
  - `Amor ↔ Humano` (*Casal* / *Romance*)
- **5 divergências não bloqueantes da auditoria v2.5 resolvidas:**
  1. **E2E multiplataforma (`scripts/test_e2e_ui.mjs`):** agora detecta Chrome/Chromium/Edge em Windows, Linux e macOS + `CHROME_PATH` / `chromium.executablePath()`.
  2. **Busca filtrada (`src/App.tsx`):** exibe **`filtrados / total`** (ex.: `0 / 6`) quando há filtro ativo em vez de `"Coleção 0"`.
  3. **Emoji de `Brasa (81)`:** trocado de `🌋` para **`☄️`**, diferenciando de `Lava (6)` e `Vulcão (13)`.
  4. **Comentários internos atualizados:** removidas referências antigas a `"10.000 itens"` em `game.ts`, `organic.ts`, `validate_catalog.ts`, `test_organic.ts`, `generate_expansion_v23.mjs` e `expansion_v23.ts`.
  5. **Nota de build determinístico:** variação de ~3 kB entre Windows e Linux/VM é esperada por normalização de quebras de linha (CRLF/LF) e versão do bundler; conteúdo e `dist/index.html` compilados são funcionais e equivalentes.

## v2.5 — Operadores (`Humano`/`Céu`/`Ovo`), Limpeza de Hubs & Fixes do Playtest ao Vivo

- **Regra inviolável mantida:** todos os **10.003 IDs (`0..10002`)** preservados 100% — compatibilidade total com saves v1–v2.4.
- **Operadores & quebra de hubs-sumidouro (achados no experimento de 92 testes `Humano + Tudo`):**
  - `src/organic.ts`: fim do vazamento de categoria secundária (`Humano` não vaza mais `"cidade"` para gerar *Pão de Açúcar / Muralha / El Dorado / Ruínas*), regras de operador `humano` em 17 domínios, variação determinística em `catalogHits` (preservando `Zeus + Oceano = Poseidon`), expansão de `ENTITY_TRAITS` / `TOKEN_TRAITS` (Dragon Ball, Naruto, Frankenstein, Céu Limpo, Ovo de Dragão, Muralha, Machado, Lente, Lâmpada, Ovo) e backups em `SPECIFIC_PAIR_RULES`.
  - `scripts/curated_recipes_v24.mjs`: 54 novas receitas artesanais (`Avião+Humano=Piloto`, `Comida+Humano=Chef`, `Machado+Humano=Lenhador`, `Peixe+Humano=Pescador`, `Mar+Humano=Marinheiro`, `Ferro+Humano=Ferreiro`, `Lâmpada+Humano=Cientista`, `Fogo+Humano=Bombeiro`, `Dragão+Humano=Domador`, `Churrasco+Humano=Gaúcho`, `Amazônia+Humano=Bandeirante`, `Boitatá+Humano=Curupira`, `Minato Namikaze+Humano=Naruto`, `Dragon Ball Z+Humano=Goku`, `Céu Limpo+Fogo=Sol`, `Lente+Céu Limpo=Telescópio`, `Fogo+Ovo de Dragão=Dragão`, `Poeira+Brasa=Cinza`, `Ferro+Muralha=Fortaleza`, `Dragon Ball Z+Nuvem Voadora=Goku`, `Dragon Ball Z+Fogo/Raio/Ouro=Super Saiyajin`) + 4 novos `X+X` (`Muralha→Castelo→Fortaleza`, `Ninja→Seita`, `Lente→Binóculos`).
  - `RECIPE_OVERRIDES` em `src/game.ts`: `Peixe + Espada → 🐠 Peixe-Espada` *(era Farol)* e `Árvore + Churrasco → 🔥 Fogueira` *(era Amazônia)*.
- **Fixes reais de UI/UX & Mobile:**
  - **Toast contido no `<main>` abaixo do banner do Desafio do Dia:** nunca mais tampa o desafio nem invade a sidebar `Coleção`.
  - **Banner do Desafio concluído:** permanece visível em verde (`🏆 Desafio concluído: ... · 🔥 Xd`) até o jogador fechar.
  - **Contagem exata de passos do Desafio do Dia:** BFS agora conta exatamente os nós faltantes na árvore da receita (reduz `-1` passo por fusão sugerida, banner e modal sempre sincronizados!).
  - **Barra inferior mobile em 2 linhas (`390×844`):** barra de seleção centralizada acima da linha de `Desfazer / Última / Área`, sem empurrar `Duplicar`, `Remover` ou `Área` pra fora da tela.
  - **`Organizar em grade` com largura dinâmica por chip:** zero corte na borda esquerda e zero sobreposição em nomes longos.
  - **`findFreeWorldPos` com limites visíveis do canvas:** `"Colocar os dois na área"` e cliques da coleção nunca mais spawnam fora da tela.
  - **Pílula `Última:` com botão `🔄 Inverter!` funcional:** clicar no selo já coloca os 2 chips na ordem inversa para testar o Par Espelho.
  - **`ItemDetailModal` com ingredientes clicáveis** para navegar na árvore de receitas.
  - **Conquista `Mesa Lotada` (`maxBoard` persistente):** não reverte ao limpar a área; textos corrigidos em `Rei Macaco dos Céus` e `Lenda do Infinito`.
  - **Polimentos:** busca sem duplo `×` (`type="text" inputMode="search"`), faixa rápida de categorias em `flex-wrap` sem corte lateral, clique esquerdo em `Ocultos` abre detalhes para restaurar, temas sem truncamento nas Configurações e versão `v2.5`.

## v2.4 Final — Curadoria Potente + Blocos P1 (UI), P2 (UX) e P3 (3 itens bônus append-only)

- **Regra inviolável de compatibilidade:** índices `0..9999` 100% preservados; 3 novos itens pedidos pelo Matheus entraram em *append-only* nos IDs `10000..10002` (**`10.003`** itens totais, saves v1/v2/v2.2/v2.3 intactos).
- **Bloco P3 — 3 novos itens bônus + pares espelho:**
  - **`⚪ Buraco Branco (10000, cost 6)`:** `Buraco Negro → Luz = Buraco Branco` | `Luz → Buraco Negro = Horizonte de Eventos` (+ `Buraco Negro + Espelho/Tempo`).
  - **`⚡ Minato Namikaze (10001, cost 7)`:** `Naruto → Raio = Minato Namikaze` | `Raio → Naruto = Rasengan` (+ `Naruto + Tempo`, `Rasengan + Raio`, `Ninja + Relâmpago Divino`).
  - **`🥋 Goku (10002, cost 7)`:** `Sun Wukong → Estrela = Goku` | `Estrela → Sun Wukong = Dragon Ball` (+ `Sun Wukong + Espaço`, `Dragon Ball + Guerreiro/Nuvem Kinto`, `Kamehameha + Humano`, `Goku + Raio = Super Saiyajin`, `Goku + Qi = Kamehameha`).
- **Bloco P2 — UX rápido:**
  - **Pílula `Última:`** clicável na barra inferior do canvas (`Última: A →/+ B = C`, abre detalhes do item resultante e mostra badge `🔄 Inverter!` quando existe par espelho inédito).
  - **Aviso de Par Espelho disponível:** `combine()` retorna `hasUndiscoveredMirror` e o toast avisa `· 🔄 Dica: tente inverter a ordem!`.
  - **Streak & Passos Mínimos no Desafio do Dia (100% offline):** `computeDailyStreak` (`🔥 Xd` com recorde no tooltip) e `getDailyMinSteps` (BFS exato do estado atual até o alvo).
- **Bloco P1 — 6 bugs reais de UI corrigidos + faixa rápida de categorias:**
  - Placeholder curto `"Buscar… (Ctrl+F)"` sem cortar na sidebar de `340px`.
  - Botão `Abrir coleção` centralizado em `data-drawer="closed"` (zero corte na borda direita).
  - Seta de ordenação coerente por modo (`sortReverse` + `sortDirectionMeta`: `Nome` padrão `A → Z ↑`, `Recentes` padrão `↓`, `Tamanho`/`Emoji` `↑`, reseta ao trocar o modo).
  - `"Revelar 2º item"` na Dica Inteligente agora persiste ao fechar/reabrir o modal enquanto for a mesma dica (`revealedHintKey`).
  - Alto contraste nas Configurações: `✓`, `aria-pressed`, borda e halo dourado nos controles selecionados (e `✓` no tema ativo).
  - Conquistas separando **Em andamento** (ordenadas por maior `%` de progresso) vs **🏆 Desbloqueadas**, com filtro rápido `Todas / Em andamento / Desbloqueadas`.
  - Faixa horizontal de categorias em 1 clique (`Todos`, `Brasil`, `Murim`, `Animais`, `Comida`, `Natureza` + `Todas ▾`).
- **Módulo `scripts/curated_recipes_v24.mjs`:**
  - **30 `INGREDIENT_ALIASES`** resolvendo todos os **133 ingredientes ausentes** nos 17 módulos lexicais (`stillMissing: 0`!).
  - **515 receitas simétricas artesanais** (`CREATIVE_SYM_V24`), incluindo pontes resgatando folhas icônicas — `leafNew`: `3.842` → **`3.757`**, `multiInNew (inDeg ≥ 2)`: `15` → **`138`**.
  - **30 novas evoluções naturais `X + X`** (`SELF_MERGE_V24`, sincronizadas com `SELF_MERGE_BRIDGE` em `src/organic.ts`, zero `"Mega X"` inventado).
  - **5 `DIR_TRIPLES` corrigidos** + **193 novas triplas direcionais** (`174` → **`367`** triplas direcionais `A → B ≠ B → A`!).
- **Alocador topológico lexical:** **0 fallbacks de domínio**, **0 fallbacks aleatórios**, **0 ciclos desconectados** (`4.453` receitas diretas + `540` fallbacks lexicais).
- **Motor orgânico (`src/organic.ts`):** +`32` novas `ORGANIC_RULES`, traços expandidos e easter eggs diretos (incluindo *Buraco Branco*, *Minato Namikaze* e *Goku*).
- **Revisão da base `0..4999`:** 19 traduções/nomes limpos (`4259: Sachê de Chá`, `4803: Super Cogumelo`, `3504: Jabba the Hutt`, `3304: Peixe com Fritas`, etc.).
- **Multi-categorias (`1.033` → `1.068`)**, **Desafio do Dia curado** (`dailyPool`: `8.949` itens) e **7/7 E2E Playwright PASS**!
- **Build único `dist/index.html`:** `1.455,89 kB` (`470,01 kB` gzip / `1.455.886` bytes).

## v2.3 — 10.000 itens curados, fusão direcional, Murim & Cultivo, 50 conquistas e E2E Playwright

- **Catálogo dobrado e curado (5.000 → 10.000 itens exatos, zero matriz cartesiana):** 17 módulos lexicais curados em `scripts/lexicon_v23/*.mjs`, preservando os índices `0..4999` (append-only) para total compatibilidade com saves v1/v2. Sufixo máximo em `ITEMS_V23`: `"de Jade"` (15); zero erros de concordância de gênero; zero `"Mega X"` não canônico.
- **Alocador topológico 100% semântico (`scripts/generate_expansion_v23.mjs`):** **0 fallbacks aleatórios** e **0 ciclos desconectados** — `4.386` receitas primárias diretas + `608` fallbacks semânticos usando exclusivamente âncoras reais de domínio.
- **Revisão cirúrgica da base `0..4999` (sem mudar índice):** `1843` separado em `🌾 Lavrador` (`cidade`) enquanto o novo **`🧘 Cultivador`** nasceu nativamente em **`murim`**; mais ~30 correções de tradução/emoji na base (`Lama 🟤`, `Encontro Romântico`, `Vidraça 🪟`, `Chip 💾`, `Minério ⛏️`, `Prometeu 🔥`, `Moisés 📜`, `Ácido 🧪`, `Célula 🦠`, `Metal 🔩`, `Cão Terra-Nova 🐕`, `Sonda Rover 🤖`, `Flor de Dente-de-Leão`, `Rum de Barbados`, etc.).
- **Limpeza de emojis:** zero `U+1F32B` / `U+1F6D0`; `⚙️` caiu de `358` → **`2`** em todo o catálogo de 10.000 itens; top emoji agora é `🌋` (`115`), `🌊` = `86`.
- **🥋 Novo Ramo Murim & Cultivo (`364` primários + multi-categorias)** e **🇧🇷 Ramo Brasil expandido (`901` primários + multi-categorias)**.
- **➡️ Fusão direcional (`A → B ≠ B → A`, `174` triplas direcionais):** inclui `Água ↔ Fogo`, `Fogo ↔ Oceano` (*Vulcão Submarino / Ilha Vulcânica*), `Sun Wukong ↔ Dragão` (*Rei Dragão dos Mares / Armadura Dourada*), `Dragão ↔ Yin Yang` (*Dragão do Equilíbrio / Harmonia Dracônica*), `Dragão ↔ Tempestade` (*Dragão da Tempestade / Trovão do Dragão*), `Sun Wukong ↔ Tempestade` (*Nuvem Voadora / Tribulação Celestial*), `Dragão ↔ Lago Sagrado`, `Yin ↔ Yang`, `Pedra ↔ Árvore`. Micro-badge `A → B` ao pairar e toast `🔄 Par Espelho!`.
- **Custos exatos via Dijkstra no grafo efetivo (`CLEANUP_OVERRIDES.cost`):** `Vida = 5`, `Animal = 6` *(antes 12)*, `Cobra = 4`, `Peixe = 4`, `Abelha = 4`, `Cachorro = 6`, `Gato = 6`, `Cultivador = 8`, `Tribulação Celestial = 8` *(antes 5)*; pool do Desafio do Dia (`cost 4..8`) = `8.925` itens.
- **🏆 50 conquistas únicas** em 6 abas (`Escala`, `Brasil`, `Murim`, `Direcional`, `Temas`, `Maestria`) e **🎯 Dica Inteligente em 3 modos** (`Geral`, `🇧🇷 Brasil`, `🎯 Desafio do Dia` com BFS exato e botão `💡 Dica` no banner).
- **Playtest fixes + E2E Playwright:** bounce real no `noMatch` (Fix #1 anti-empilhamento, testado com `135,6px` de separação no Chrome headless!), `scripts/test_e2e_ui.mjs` (`npm run test:e2e`) cobrindo os 6 fluxos de UI.
- **Build único `dist/index.html`:** `1.428,91 kB` (`461,64 kB` gzip).

## v2.2 — dica Brasil em 2 passos e rota da Nárnia

- **Dica Inteligente Priorizar Brasil com ponte em 2 passos:** se não houver receita Brasil direta em 1 passo, a dica procura um par que destrava um item Brasil na fusão seguinte, com selo "Rumo ao Ramo Brasil (1 passo antes)". Sem rota em 1–2 passos, avisa na cara em vez de parecer bug silencioso.
- **Rota acessível rumo à Nárnia**, sem brigar com a receita oficial do Iglu: Madeira + Casa (ou Espelho / Bruxa) → 🚪 Guarda-Roupa; Guarda-Roupa + Neve (ou Gelo / Floresta / Magia / Leão) → 🦁 Nárnia.
- **Chips da dica prontos pra fundir:** os dois itens colocados na área nascem separados e desselecionados — é só pegar um e soltar em cima do outro.
- Testes automatizados aprovados, incluindo a rota Madeira + Casa → Guarda-Roupa → + Neve → Nárnia.

## v2.1 — correções dos playtests

Playtests reais no PC caçando "Nárnia" e testando função por função acharam bugs de raiz:

- **Causa raiz da dica inválida e de Vapor + Vento:** receitas indexadas por ID numérico, mas a busca comparava os IDs como texto, errando o mapa em milhares de receitas. Corrigido — Montanha + Parede = 🏰 Fortaleza e Vapor + Vento = ☁️ Nuvem fundem de verdade, e toda dica promete só o que a fusão cumpre.
- **"Colocar os dois na área"** mostrava só um chip: corrigida a inserção dos dois itens no mesmo passo.
- **Repulsão anti-sobreposição:** chip novo (de fusão, da dica ou da coleção) nasce em espaço livre, nunca empilhado sobre outro.
- **Pedra + Árvore = 🪓 Machado** (e Machado + Árvore = Madeira), corrigindo o "Rocha" sem sentido herdado do dataset.
- **Emojis corrigidos:** Cinza 🌫️ (não confunde com Lava/Vulcão), Vapor ♨️ (não confunde com Fumaça), Amazônia e outros.
- **Acúmulos naturais X+X:** Nuvem + Nuvem = Tempestade, Rocha + Rocha = Montanha, Onda + Onda = Tsunami, Casa + Casa = Cidade — zero "Mega X" inventado.
- **Prefixos legítimos liberados:** Rei, Portal, Mega e afins valem quando pertencem a um conceito real (Rei da Noite, Portal, Megazord); só a fabricação genérica/recursiva é barrada.

## v2 — fusões orgânicas e pacote completo

Reescrita a partir do código original da v1, após análise comparativa com o jogo que inspirou o projeto:

- **Motor de fusões orgânicas** (`src/organic.ts`): ~40 domínios semânticos e 65+ regras temáticas; pares sem receita fazem ponte pro catálogo antes de criar algo novo (Zeus + Oceano = Poseidon, Zeus + Fogo = Prometeu, Zeus + Madeira = Carvalho, Zeus + Montanha = Olimpo). Trava anti-empilhamento e fusão honesta ("não reagiram") quando não há ponte temática.
- **Visual e som:** constelação de partículas interativa, 5 sons via Web Audio API sem arquivos, temas (padrão dark cósmico vermelho).
- **Controles:** arrastar da coleção direto pra fundir, alvo brilhando, arrastar pra coleção apaga, descoberta rápida sem bloquear a tela, canvas infinito com zoom/pan, seleção múltipla, Ctrl+Z/C/V, botão direito apaga.
- **Coleção e extras:** filtro Só Únicos, ocultar/restaurar, 5 ordenações + inverter, Desafio do Dia offline determinístico por data, 9 Conquistas, Dica Inteligente com Priorizar Ramo Brasil.
- **Compatibilidade:** mesmos 3 slots de save da v1, migração automática da área.

## v1 — primeira versão

- Catálogo curado em português: **5.000 itens**, **42.992 receitas**, todos alcançáveis a partir de Água, Fogo, Vento e Terra.
- **Ramo Brasil com 94 itens:** Amazônia, Feijoada, Capoeira, Carnaval, capitais, folclore e mais.
- Começa do zero, **3 slots isolados** com autosave, exportar/importar e duplicar.
- Fusão arrastando um item sobre outro; coleção com busca, categorias e ordenação por tipo de emoji.
- Tema dark cósmico vermelho, com troca de tema nas configurações; layout retrato/paisagem.
- Publicada no GitHub Pages em 18/12/2026. Código original preservado em `v1-src-original/`.

*Created by Mlos*

