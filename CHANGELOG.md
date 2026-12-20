# Changelog — ∞ Infinity Creator ∞

*Created by Mlos*

Histórico de desenvolvimento, tudo em 18/12/2026, a partir do hábito de jogar Infinite Craft e da ideia de ter uma versão própria, em português, com ramo Brasil.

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

