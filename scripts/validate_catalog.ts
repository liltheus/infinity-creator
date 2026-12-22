// Validador completo da v2.6 (10.050 itens append-only, BFS no grafo efetivo,
// teto de sufixos <= 15, concordância de gênero, teto de emojis/⚙️ <= 60,
// custos coerentes, zero emojis quebrados e 50 conquistas).
// Created by Mlos
import assert from "node:assert/strict";
import { RECIPES } from "../src/catalog.ts";
import {
  DIRECTED_RECIPES_V23,
  ITEMS_V23,
  SYMMETRIC_RECIPES_V23,
} from "../src/expansion_v23.ts";
import {
  ALL_ITEMS,
  CATALOG_SIZE,
  computeAchievements,
  freshSave,
} from "../src/game.ts";
import { normStr } from "../src/organic.ts";

export function validateCatalogV23(): void {
  assert.equal(CATALOG_SIZE, 10050, `CATALOG_SIZE deve ser 10050, mas é ${CATALOG_SIZE}`);
  assert.equal(ALL_ITEMS.length, 10050);
  assert.equal(ITEMS_V23.length, 5050);

  // 1) Duplicatas, emojis quebrados, termos banidos e "Mega X" inventado
  const seenExact = new Map<string, number>();
  const seenNames = new Map<string, number>();
  const exactDupes: string[] = [];
  const duplicates: string[] = [];
  const PT_BR_HOMOGRAPHS = new Set(["coco", "marco", "roma", "saque"]);
  const badEmojis: string[] = [];
  const bannedTerms = [
    "kelp",
    "geysir",
    "mountain dew",
    "krakken",
    "sunami",
    "firegoatse",
    "ensopadoido",
    "firefie",
    "baconator",
    "smokey bear",
    "burning man",
    "dragon roll",
    "old faithful",
    "sandpunk",
    "snowpunk",
    "rice krispies",
  ];
  const CANONICAL_MEGA = new Set([
    "megazord",
    "mega man",
    "mega man x",
    "mega-sena",
    "megalodonte",
    "megalossauro",
  ]);
  const bannedHits: string[] = [];
  const badMega: string[] = [];

  for (let i = 0; i < ALL_ITEMS.length; i++) {
    const [name, emoji] = ALL_ITEMS[i]!;
    const exact = name.toLowerCase().trim();
    if (seenExact.has(exact)) {
      exactDupes.push(`${i}:${name} == ${seenExact.get(exact)}`);
    } else {
      seenExact.set(exact, i);
    }

    const n = normStr(name);
    if (seenNames.has(n)) {
      if (!PT_BR_HOMOGRAPHS.has(n)) {
        duplicates.push(`${i}:${name} == ${seenNames.get(n)}`);
      }
    } else {
      seenNames.set(n, i);
    }

    if (!emoji || emoji.trim().length === 0 || emoji.includes("\u{1F32B}") || emoji.includes("\u{1F6D0}")) {
      badEmojis.push(`${i}:${name}:${emoji}`);
    }

    for (const term of bannedTerms) {
      if (n === term || n.includes("mountain dew")) {
        bannedHits.push(`${i}:${name}`);
        break;
      }
    }

    if (i >= 5000 && /\bmega\b/i.test(n) && !CANONICAL_MEGA.has(n)) {
      badMega.push(`${i}:${name}`);
    }
  }

  assert.equal(exactDupes.length, 0, `Duplicatas exatas: ${exactDupes.slice(0, 10).join(", ")}`);
  assert.equal(duplicates.length, 0, `Duplicatas normalizadas: ${duplicates.slice(0, 10).join(", ")}`);
  assert.equal(badEmojis.length, 0, `Emojis quebrados: ${badEmojis.slice(0, 10).join(", ")}`);
  assert.equal(bannedHits.length, 0, `Termos banidos/inglês: ${bannedHits.slice(0, 10).join(", ")}`);
  assert.equal(badMega.length, 0, `"Mega X" não canônico em ITEMS_V23: ${badMega.join(", ")}`);

  // 2) Curadoria real dos 5.000 novos: teto de sufixos <= 15 e concordância de gênero
  const sufFreq = new Map<string, number>();
  const genderErrors: string[] = [];
  const FEM_NOUNS =
    /^(Escultura|Pintura|Gravura|Sinfonia|Melodia|Ópera|Balada|Árvore|Flor|Estrela|Nebulosa|Lua|Espada|Lança|Armadura|Coroa|Foice|Besta|Torre|Ponte|Cidadela|Fortaleza|Biblioteca|Sopa|Torta|Salada|Pizza|Lasanha|Panqueca|Gelatina|Compota|Geleia|Empada|Bateria|Antena|Lente|Turbina|Fórmula|Teoria)$/i;
  const MASC_ADJ =
    /^(Magnético|Biológico|Quântico|Térmico|Elétrico|Óptico|Acústico|Eólico|Hidráulico|Geotérmico|Criogênico|Botânico|Marinho|Orbital|Cristalino|Dourado|Noturno|Clássico|Moderno|Holográfico|Arcano|Prateado|Gelado|Cansado|Sagrado|Antigo|Escuro|Vermelho|Preto|Branco|Amarelo)$/i;

  for (const row of ITEMS_V23) {
    const name = row[0];
    const parts = name.split(" ");
    if (parts.length >= 2) {
      const last = parts.slice(1).join(" ");
      sufFreq.set(last, (sufFreq.get(last) ?? 0) + 1);
      if (parts.length === 2 && FEM_NOUNS.test(parts[0]!) && MASC_ADJ.test(parts[1]!)) {
        genderErrors.push(name);
      }
    }
  }
  const overSuf = [...sufFreq.entries()]
    .filter(([, cnt]) => cnt > 15)
    .sort((a, b) => b[1] - a[1]);
  assert.equal(
    overSuf.length,
    0,
    `Sufixos repetidos acima de 15 em ITEMS_V23: ${overSuf.map(([s, c]) => `"${s}":${c}`).join(", ")}`,
  );
  assert.equal(
    genderErrors.length,
    0,
    `Erros de concordância de gênero encontrados: ${genderErrors.join(", ")}`,
  );

  // 3) Teto de emojis (nenhum emoji > 150 em 10k; ⚙️ <= 60)
  const emFreq = new Map<string, number>();
  for (const it of ALL_ITEMS) {
    emFreq.set(it[1], (emFreq.get(it[1]) ?? 0) + 1);
  }
  const gearCount = emFreq.get("⚙️") ?? 0;
  assert.ok(gearCount <= 60, `⚙️ deve ter <= 60 itens, tem ${gearCount}`);
  const overEmoji = [...emFreq.entries()]
    .filter(([, cnt]) => cnt > 150)
    .sort((a, b) => b[1] - a[1]);
  assert.equal(
    overEmoji.length,
    0,
    `Emojis acima do teto de 150: ${overEmoji.map(([e, c]) => `${e}:${c}`).join(", ")}`,
  );

  // 4) BFS de alcançabilidade no GRAFO EFETIVO DE RUNTIME (exatamente igual a src/game.ts!)
  const symKey = (a: number, b: number) => (a <= b ? `${a}|${b}` : `${b}|${a}`);
  const dirKey = (a: number, b: number) => `${a}>${b}`;
  const effectiveSym = new Map<string, number>();
  const effectiveDir = new Map<string, number>();

  for (let i = 0; i + 2 < RECIPES.length; i += 3) {
    effectiveSym.set(symKey(RECIPES[i]!, RECIPES[i + 1]!), RECIPES[i + 2]!);
  }
  effectiveSym.set(symKey(24, 30), 3619);
  effectiveSym.set(symKey(30, 3619), 117);
  for (let i = 0; i + 2 < SYMMETRIC_RECIPES_V23.length; i += 3) {
    effectiveSym.set(
      symKey(SYMMETRIC_RECIPES_V23[i]!, SYMMETRIC_RECIPES_V23[i + 1]!),
      SYMMETRIC_RECIPES_V23[i + 2]!,
    );
  }
  for (let i = 0; i + 2 < DIRECTED_RECIPES_V23.length; i += 3) {
    effectiveDir.set(
      dirKey(DIRECTED_RECIPES_V23[i]!, DIRECTED_RECIPES_V23[i + 1]!),
      DIRECTED_RECIPES_V23[i + 2]!,
    );
  }

  const adj: [number, number, number][][] = Array.from({ length: CATALOG_SIZE }, () => []);
  for (const [k, res] of effectiveDir.entries()) {
    const [sa, sb] = k.split(">");
    const a = Number(sa);
    const b = Number(sb);
    adj[a]?.push([a, b, res]);
    if (b !== a) adj[b]?.push([a, b, res]);
  }
  for (const [k, res] of effectiveSym.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    if (effectiveDir.has(dirKey(a, b)) && effectiveDir.has(dirKey(b, a))) continue;
    adj[a]?.push([a, b, res]);
    if (b !== a) adj[b]?.push([a, b, res]);
  }

  const reached = new Uint8Array(CATALOG_SIZE);
  const queue: number[] = [0, 1, 2, 3];
  for (const b of queue) reached[b] = 1;
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++]!;
    const edges = adj[u]!;
    for (let i = 0; i < edges.length; i++) {
      const [a, b, res] = edges[i]!;
      const other = a === u ? b : a;
      if (!reached[other] || reached[res]) continue;
      reached[res] = 1;
      queue.push(res);
    }
  }

  let unreachableCount = 0;
  const sampleUnreach: string[] = [];
  for (let i = 0; i < CATALOG_SIZE; i++) {
    if (!reached[i]) {
      unreachableCount++;
      if (sampleUnreach.length < 10) sampleUnreach.push(`${i}:${ALL_ITEMS[i]![0]}`);
    }
  }
  assert.equal(unreachableCount, 0, `${unreachableCount} itens inalcançáveis: ${sampleUnreach.join(", ")}`);

  // 5) Coerência de custos (evita bugs no sorteio do Desafio do Dia)
  const costOf = (name: string) => {
    const idx = ALL_ITEMS.findIndex((x) => normStr(x[0]) === normStr(name));
    assert.ok(idx >= 0, `Item não encontrado p/ checagem de custo: ${name}`);
    return ALL_ITEMS[idx]![3];
  };
  for (let i = 0; i < ALL_ITEMS.length; i++) {
    const c = ALL_ITEMS[i]![3];
    assert.ok(c >= 1 && c < 100, `Custo inválido em ${i}:${ALL_ITEMS[i]![0]} (${c})`);
  }
  const cVida = costOf("Vida");
  const cAnimal = costOf("Animal");
  const cTrib = costOf("Tribulação Celestial");
  assert.ok(cVida <= 6, `Vida deve ter custo <= 6, tem ${cVida}`);
  assert.ok(cAnimal <= 8, `Animal deve ter custo <= 8, tem ${cAnimal}`);
  assert.ok(cTrib >= 7, `Tribulação Celestial deve ter custo >= 7, tem ${cTrib}`);

  // 6) Exatamente 50 conquistas únicas + curadoria v2.4 (>= 340 direcionais)
  const dirCount = DIRECTED_RECIPES_V23.length / 3;
  assert.ok(dirCount >= 360, `Esperado >= 360 receitas direcionais na v2.4 final, encontrado ${dirCount}`);
  const achs = computeAchievements(freshSave());
  assert.equal(achs.length, 50, `Esperado 50 conquistas, encontrado ${achs.length}`);
  assert.equal(new Set(achs.map((a) => a.id)).size, 50, "IDs de conquistas devem ser únicos");

  const maxSuf = [...sufFreq.entries()].sort((a, b) => b[1] - a[1])[0];
  const topEm = [...emFreq.entries()].sort((a, b) => b[1] - a[1])[0];
  console.log(
    `VALIDATOR PASS: ${CATALOG_SIZE} itens | 0 dupes | 0 emojis quebrados | 0 termos banidos | 0 Mega X | 0 concordância | max sufixo="${maxSuf?.[0]}"(${maxSuf?.[1]}) | top emoji=${topEm?.[0]}(${topEm?.[1]}) | ⚙️=${gearCount} | 🌊=${emFreq.get("🌊") ?? 0} | direcionais=${dirCount} | BFS 100% | custos(Vida=${cVida}, Animal=${cAnimal}, Tribulação=${cTrib}) | ${achs.length} conquistas`,
  );
}
