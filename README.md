# ∞ Infinity Creator ∞ v3.0

*Created by Mlos*

Jogo de combinar elementos em português, 100% offline (**PWA instalável**), compilado em um único `index.html` autossuficiente com **50.000 itens** (*single-file gzip* + grafo CSR `TypedArray`).

## Novidades da v3.0 (50.000 itens — Rodada de Curadoria r2)

- **50.000 itens exatos (`0..10099` 100% append-only + `39.900` novos `10100..49999`):** compatibilidade total com saves v1–v2.7.
- **269/269 (100%) receitas autorais artesanais:** 50 do piloto (*Trunks, Ace, Igris, Ellie* custo 7, *Jin Mori* custo 8, *Sítio do Picapau Amarelo, Castelo Rá-Tim-Bum, Irmão do Jorel*) + **219 Murim/Cultivo/Manhwas/Favoritos** (incluindo pacote completo de *I Am the Fated Villain* — **Gu Changge**, *Yue Mingkong, Gu Xian'er, Su Qingge, Jiang Chuchu, Filho da Sorte, Ye Chen, Sistema do Vilão, Clã Imortal Gu, Wang Zijin* — *The Greatest Estate Developer, Nano Machine, Mount Hua, Northern Blade, Murim Login, Doctor's Rebirth, Reverend Insanity, Baldur's Gate 3* e os 70 conceitos profundos de Mundo Murim).
- **Rodada de curadoria r2 (auditoria Wang Zijin):**
  - **Dead ends derrubados de `83,8%` → `36,0%`** (`14.364/39.900`, melhor que os `43,68%` da base!) via árvore larga em grupos temáticos + receitas reais ICW + pontes de 2ª rota.
  - **Estados reais do Brasil (`100%` via IBGE oficial):** todas as `3.182` cidades brasileiras (`brazil_cities`) têm UF real (`776` `wikidata-state` + `2.372` `state-chain`, zero cidade sem estado).
  - **Receitas sem `anchor` absurdo e sem fallbacks aleatórios (`0`):** `subtype-keyword` (`1.752`), `wikidata-work` (`87`), `wikidata-country` (`5.852`), `country-chain` (`13.605`, mesmo país+bucket) e `subtype-chain` (`14.718`, mesmo bucket+subtipo).
  - **InfiniteCraftWiki (MIT) limpo em PT-BR + receitas reais:** `2.812` itens limpos (`7,0%` — `194` allowlist traduzida + `2.618` `ICW ∩ Wikidata`, teto limpo sem injetar inglês genérico/word-salad) + **`578` receitas reais** extraídas de `dat-1..10.json` (`469` primárias `icw-real` + `109` bônus).
  - **Reequilíbrio & limpeza:** `natureza` primária nos novos saltou de `4` → **`390`** (`plants_trees` + flora migrada + lista curada BR/mundial), artes marciais migradas para **`murim`** (`392` primários / `1.667` multi-cat — `Caratê`, `Jiu-Jitsu`, `Kendô`, `Pancrácio`, `Judô paralímpico`), `959` ruídos removidos (`0` códigos `NGC`/`IC`, `0` `Soneto N`, `0` `PAT`/`DOP`/`IGP`, binômios latinos), teto de `Castelo` em `landmarks` (`333/2.370`) e `Batalha/Guerra` em `historical_events` (`442/856`).
  - **0 duplicados normalizados** mesmo ignorando pontuação/hífens (`dedupeKey`), **emojis semânticos por palavra-chave/subtipo** (`🥋`, `✈️`, `🙏`, `🏛️`, `🏙️`...) e **Desafio do Dia curado** (só base, autorais ou itens famosos `fame >= 55`).
  - **Build 100% reprodutível & PWA v3.0:** Tailwind v4 restrito com `@source` (2 builds consecutivos = SHA-256 idêntico), `esbuild` declarado em `devDependencies`, `CACHE_NAME = "infinity-creator-v3.0"` e pacote `publish.zip` contendo apenas os arquivos estáticos de deploy na raiz.

## Base da v2.7 (Pontes Intuitivas, Animes/Séries/Desenhos, Bússola, Caça Livre & PWA Offline)

- **10.100 itens (IDs `0..10049` 100% preservados + 50 novos append-only `10050..10099`):** pacote completo de **Mídia/Pontes** (*Série, Desenho Animado*), **Animes** (*Saiyajin, Oozaru, Cell, Sanji, Nami, Chopper, Ichigo, Eren Yeager, Levi Ackerman, Gon, Killua, Light Yagami, Ryuk, Edward Elric, Guts, Seiya, Denji, Jiraiya*), **Desenhos Clássicos & BR** (*Ben 10, Aang, Hora de Aventura, Finn e Jake, Os Simpsons, Homer Simpson, Rick e Morty, Gravity Falls, Apenas um Show, Coragem o Cão Covarde, Meninas Superpoderosas, Padrinhos Mágicos, Jovens Titãs, Mônica, Pato Donald*) e **Séries & TV** (*Chaves, Chapolin, Seu Madruga, Todo Mundo Odeia o Chris, Supernatural, The Boys, Homelander, Walter White, La Casa de Papel, Peaky Blinders, Arcane, Wandinha, Jon Snow, Eleven, Deku*).
- **Pontes Intuitivas & Luffy Duplo:** `Borracha + Macaco = Luffy` **E** `Pirata + Borracha = Luffy` (ambos os sentidos!), além de rotas curtas e naturais para *Ar (5), Seiva (5), Borracha (6), Macaco (5), Pirata (5), Qi (6), Tempo (5), Magia (5), Anime (6), Desenho Animado (6), Série (7), Dragon Ball, Pikachu, Pernalonga* e as pontes `in=1` pesadas do Brasil (*Sertão, São Paulo, Feijão, Mata Atlântica, Rio de Janeiro, Bahia, Minas Gerais*).
- **405 fusões direcionais (`A → B ≠ B → A`):** +14 crossovers direcionais (*Goku ↔ Macaco*, *Professor ↔ Química*, *Criança ↔ Relógio*, *Criança ↔ Barril*, *Humano ↔ Caderno*, *Motosserra ↔ Demônio*, *Super-Herói ↔ Vilão*, *Goku ↔ Naruto*, *Goku ↔ Saitama*, *Goku ↔ Luffy*, *Goku ↔ Superman*, *Luffy ↔ Naruto*, *Batman ↔ Homem-Aranha*, *Chaves ↔ Chapolin*).
- **Contador de Segredos & Selo `⇄` na coleção:** mostra quantas fusões inéditas estão prontas agora e sinaliza itens que participam de Par Espelho.
- **Árvore de Receitas (2 níveis + "Usado em"):** o modal de detalhes exibe o card de segredos, sub-linhas da árvore de origem e todas as descobertas já feitas usando o item.
- **Dica Bússola:** 8 modos (*Geral, Desafio, Caça Livre, Direcional, Brasil, Pop/Animes, Murim, Animais*) com ponte 2-passos e trilha BFS real até o ramo escolhido.
- **Modo Caça Livre:** sorteia missões por tema na pílula compacta superior com contagem exata de passos e troca rápida.
- **Som por Raridade & Par Espelho (Web Audio 0 KB):** timbres distintos para *Comum, Épico, Lendário / Desafio / Caça Livre* e *Par Espelho*.
- **PWA Offline:** `manifest.webmanifest`, `sw.js` e ícones PNG/SVG compatíveis com `vite-plugin-singlefile` e sem tocar no `localStorage` dos saves.
- **3 melhorias da auditoria Wang Zijin:** (1) `PASS 13` de regressão de intuição com os pares reais dos playtests; (2) validação de custo máximo das pontes básicas no `validate_catalog.ts`; (3) PWA seguro (só registra SW em HTTP(S)/localhost, zero erro em `file://`).

## Base da v2.6 (Append-Only `10.050`, Operadores Espelho & Auditoria v2.5)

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

- Catálogo base e receitas comunitárias adaptados do dataset [InfiniteCraftWiki](https://github.com/expitau/InfiniteCraftWiki) (MIT), inspirado no *Infinite Craft* de Neal Agarwal.
- Expansão v3.0 (50.000 itens, rodada de curadoria r2): dados estruturados do [Wikidata](https://www.wikidata.org/) (CC0), municípios/UFs oficiais do [IBGE](https://servicodados.ibge.gov.br/api/docs/localidades), 269 itens autorais (Murim, Manhwas, Brasil & Favoritos), motor orgânico, fusão direcional, interface, testes e engenharia: **Mlos** (em parceria com Wang Zijin e Scarlet).

*Created by Mlos*
