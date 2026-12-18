// Motor do ∞ Infinity Creator ∞ v2: catálogo curado (5.000 itens / 42.992 receitas),
// fusões orgânicas semânticas, dicas inteligentes, desafio diário e conquistas.
// Created by Mlos
import { ITEMS, RECIPES } from "./catalog";
import { normStr, resolveOrganicFusion } from "./organic";

export const CATEGORIES = [
  { id: "natureza", label: "Natureza", emoji: "🌿" },
  { id: "mar", label: "Mar e monstros", emoji: "🌊" },
  { id: "animais", label: "Animais", emoji: "🐾" },
  { id: "comida", label: "Comida", emoji: "🍽️" },
  { id: "lugares", label: "Lugares", emoji: "🗺️" },
  { id: "cidade", label: "Cidade", emoji: "🏙️" },
  { id: "tecnologia", label: "Tecnologia", emoji: "🤖" },
  { id: "espaco", label: "Espaço", emoji: "🚀" },
  { id: "sobrenatural", label: "Sobrenatural", emoji: "🔮" },
  { id: "cultura-pop", label: "Cultura pop", emoji: "🎬" },
  { id: "abstratos", label: "Abstratos", emoji: "💭" },
  { id: "brasil", label: "Brasil", emoji: "🇧🇷" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const categoryLabel = (id: string) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;

export type ItemId = number | string;

export interface ItemInfo {
  id: ItemId;
  name: string;
  emoji: string;
  cat: string;
  cost: number;
  generated: boolean;
}

export const CATALOG_SIZE = ITEMS.length;
export const BASICS: ItemId[] = [0, 1, 2, 3];

// Overrides visuais para emojis confusos do dataset original (v2.1)
const EMOJI_OVERRIDES: Record<number, string> = {
  12: "♨️",  // Vapor (diferencia de Fumaça 💨)
  16: "🌫️", // Cinza (não confunde mais com Lava/Vulcão 🌋)
  943: "🌳", // Amazônia (era caixa de entrega 📦 herdada de "Amazon"!)
};

// Overrides curados de receitas incoerentes ou rotas essenciais (chave numérica menor|maior)
const RECIPE_OVERRIDES: Record<string, number> = {
  "24|30": 3619,   // Pedra + Árvore -> 🪓 Machado (era Rocha!)
  "30|3619": 117,  // Árvore + Machado -> 🌲 Madeira
};

export function catalogItem(index: number): ItemInfo {
  const row = ITEMS[index] ?? ["Mistério", "✨", "abstratos", 99];
  return {
    id: index,
    name: row[0],
    emoji: EMOJI_OVERRIDES[index] ?? row[1],
    cat: row[2],
    cost: row[3],
    generated: false,
  };
}

// Mapa par -> resultado (42.992 receitas do catálogo + overrides v2.1)
const recipeMap = new Map<string, number>();
const usageCount = new Map<number, number>();
for (let i = 0; i + 2 < RECIPES.length; i += 3) {
  const a = RECIPES[i] ?? 0;
  const b = RECIPES[i + 1] ?? 0;
  const c = RECIPES[i + 2] ?? 0;
  const k = a <= b ? `${a}|${b}` : `${b}|${a}`;
  recipeMap.set(k, RECIPE_OVERRIDES[k] ?? c);
  usageCount.set(a, (usageCount.get(a) ?? 0) + 1);
  if (b !== a) usageCount.set(b, (usageCount.get(b) ?? 0) + 1);
}
for (const [k, res] of Object.entries(RECIPE_OVERRIDES)) {
  if (!recipeMap.has(k)) {
    recipeMap.set(k, res);
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    usageCount.set(a, (usageCount.get(a) ?? 0) + 1);
    if (b !== a) usageCount.set(b, (usageCount.get(b) ?? 0) + 1);
  }
}
export const RECIPE_COUNT = recipeMap.size;

// IMPORTANTE (fix v2.1): quando ambos são IDs numéricos do catálogo, ordenar NUMERICAMENTE
// para bater 100% com recipeMap (evita bug "249|7" != "7|249" e "12|2" != "2|12"!)
export function pairKey(a: ItemId, b: ItemId): string {
  if (typeof a === "number" && typeof b === "number") {
    return a <= b ? `${a}|${b}` : `${b}|${a}`;
  }
  const sa = String(a);
  const sb = String(b);
  return sa <= sb ? `${sa}|${sb}` : `${sb}|${sa}`;
}

export interface GeneratedItem {
  name: string;
  emoji: string;
  cat: string;
}

export interface BoardChip {
  uid: string;
  id: ItemId;
  x: number; // Coordenadas em pixels de mundo (v2); v1 usava 0..1 e é migrado automaticamente
  y: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface SaveData {
  v: 1;
  discovered: ItemId[];
  generated: Record<string, GeneratedItem>;
  cache: Record<string, ItemId>;
  tried: Record<string, ItemId>;
  board: BoardChip[];
  // Campos opcionais v2 (100% retrocompatíveis com v1)
  boardCoords?: "world";
  hidden?: ItemId[];
  camera?: CameraState;
  dailyDone?: string[];
}

export function freshSave(): SaveData {
  return {
    v: 1,
    boardCoords: "world",
    discovered: [...BASICS],
    generated: {},
    cache: {},
    tried: {},
    hidden: [],
    dailyDone: [],
    camera: { x: 0, y: 0, zoom: 1 },
    board: [
      { uid: "b0", id: 0, x: -95, y: -50 },
      { uid: "b1", id: 1, x: 95, y: -50 },
      { uid: "b2", id: 2, x: -95, y: 50 },
      { uid: "b3", id: 3, x: 95, y: 50 },
    ],
  };
}

export function itemInfo(save: SaveData, id: ItemId): ItemInfo {
  if (typeof id === "number") return catalogItem(id);
  const g = save.generated[id];
  return {
    id,
    name: g?.name ?? "Mistério",
    emoji: g?.emoji ?? "✨",
    cat: g?.cat ?? "abstratos",
    cost: 99,
    generated: true,
  };
}

// ---------- Migração única ao carregar/importar save (corrige gargalo da v1!) ----------

const CAT_EMOJI: Record<string, string> = {
  natureza: "🌿",
  mar: "🌊",
  animais: "🐾",
  comida: "🍽️",
  lugares: "🗺️",
  cidade: "🏙️",
  tecnologia: "🤖",
  espaco: "🚀",
  sobrenatural: "🔮",
  "cultura-pop": "🎬",
  abstratos: "♾️",
  brasil: "🇧🇷",
};

export function migrateSave(raw: SaveData): SaveData {
  let changed = false;
  let board = raw.board;

  // Converte coordenadas normalizadas 0..1 da v1 para coordenadas de mundo (-220..220)
  const needsWorldConvert =
    raw.boardCoords !== "world" &&
    board.length > 0 &&
    board.every((c) => c.x >= 0 && c.x <= 1.2 && c.y >= 0 && c.y <= 1.2);

  if (needsWorldConvert) {
    board = board.map((c) => ({
      ...c,
      x: Math.round((c.x - 0.5) * 440),
      y: Math.round((c.y - 0.5) * 320),
    }));
    changed = true;
  }

  // Garante emoji válido em gerados herdados da v1 (roda apenas 1x no load!)
  let generated = raw.generated;
  for (const [id, g] of Object.entries(raw.generated)) {
    if (!g.emoji) {
      if (generated === raw.generated) generated = { ...raw.generated };
      generated[id] = { ...g, emoji: CAT_EMOJI[g.cat] ?? "✨" };
      changed = true;
    }
  }

  if (!changed && raw.boardCoords === "world" && raw.hidden && raw.dailyDone) {
    return raw;
  }

  return {
    ...raw,
    boardCoords: "world",
    board,
    generated,
    hidden: Array.isArray(raw.hidden) ? raw.hidden : [],
    dailyDone: Array.isArray(raw.dailyDone) ? raw.dailyDone : [],
    camera: raw.camera ?? { x: 0, y: 0, zoom: 1 },
  };
}

// ---------- Combinação (Catálogo + Motor Orgânico) ----------

export interface CombineResult {
  save: SaveData;
  resultId: ItemId | null;
  isNew: boolean;
  fromCatalog: boolean;
  fromOrganic: boolean;
  noMatch: boolean;
}

export function combine(save: SaveData, aId: ItemId, bId: ItemId): CombineResult {
  const key = pairKey(aId, bId);
  let resultId: ItemId | undefined;
  let fromCatalog = false;
  let fromOrganic = false;
  let generated = save.generated;
  let cache = save.cache;

  // 1) Receita curada exata (42.992 receitas)
  if (typeof aId === "number" && typeof bId === "number") {
    const hit = recipeMap.get(key);
    if (hit !== undefined) {
      resultId = hit;
      fromCatalog = true;
    }
  }

  // 2) Cache prévio do save (evita recalcular pares já resolvidos)
  if (resultId === undefined && save.cache[key] !== undefined) {
    const cachedId = save.cache[key]!;
    // Ignora cache antigo da v1 se tiver nome lixo empilhado ("Portal de Portal", "de Zeus", etc.)
    const cachedInfo = itemInfo(save, cachedId);
    const isOldJunk =
      typeof cachedId === "string" &&
      (/\bportal\s+de\b/i.test(normStr(cachedInfo.name)) ||
        /\bmega\b/i.test(normStr(cachedInfo.name)) ||
        /\binfinito\s+\d+/i.test(normStr(cachedInfo.name)) ||
        normStr(cachedInfo.name).includes(" de zeus"));
    if (!isOldJunk) {
      resultId = cachedId;
      fromOrganic = typeof cachedId === "string";
      fromCatalog = typeof cachedId === "number";
    }
  }

  // 3) Motor semântico orgânico (sem empilhar lixo!)
  if (resultId === undefined) {
    const infoA = itemInfo(save, aId);
    const infoB = itemInfo(save, bId);
    const taken = new Set<string>();
    for (const id of save.discovered) {
      taken.add(normStr(itemInfo(save, id).name));
    }

    const organic = resolveOrganicFusion(infoA, infoB, key, taken);
    if (!organic) {
      return {
        save,
        resultId: null,
        isNew: false,
        fromCatalog: false,
        fromOrganic: false,
        noMatch: true,
      };
    }

    if (organic.kind === "catalog") {
      resultId = organic.catalogId;
      fromCatalog = true;
      cache = { ...save.cache, [key]: resultId };
    } else {
      resultId = organic.id;
      fromOrganic = true;
      generated = {
        ...save.generated,
        [organic.id]: {
          name: organic.name,
          emoji: organic.emoji,
          cat: organic.cat,
        },
      };
      cache = { ...save.cache, [key]: organic.id };
    }
  }

  const isNew = !save.discovered.includes(resultId);
  const next: SaveData = {
    ...save,
    generated,
    cache,
    tried: { ...save.tried, [key]: resultId },
    discovered: isNew ? [...save.discovered, resultId] : save.discovered,
  };

  return {
    save: next,
    resultId,
    isNew,
    fromCatalog,
    fromOrganic,
    noMatch: false,
  };
}

// ---------- Receitas conhecidas & estatísticas ----------

export function knownParents(
  save: SaveData,
  id: ItemId,
): { a: ItemId; b: ItemId }[] {
  const out: { a: ItemId; b: ItemId }[] = [];
  for (const [key, result] of Object.entries(save.tried)) {
    if (result !== id) continue;
    const [sa, sb] = key.split("|");
    const parse = (s: string | undefined): ItemId =>
      s !== undefined && /^\d+$/.test(s) ? Number(s) : (s ?? "");
    out.push({ a: parse(sa), b: parse(sb) });
  }
  return out;
}

export function catalogUsage(id: ItemId): number {
  return typeof id === "number" ? (usageCount.get(id) ?? 0) : 0;
}

export function normalize(s: string): string {
  return normStr(s);
}

export function isValidSave(x: unknown): x is SaveData {
  if (typeof x !== "object" || x === null) return false;
  const s = x as Record<string, unknown>;
  return (
    s.v === 1 &&
    Array.isArray(s.discovered) &&
    typeof s.generated === "object" &&
    s.generated !== null &&
    typeof s.cache === "object" &&
    s.cache !== null &&
    typeof s.tried === "object" &&
    s.tried !== null &&
    Array.isArray(s.board)
  );
}

// ---------- Dica Inteligente (varre as 42.992 receitas em memória) ----------

export interface SmartHint {
  a: number;
  b: number;
  result: number;
  resultCat: string;
  brasilMode?: "direct" | "two-step" | "fallback";
  brasilTarget?: number;
}

export function findSmartHint(save: SaveData, preferBrasil = false): SmartHint | null {
  const discNums = new Set<number>();
  for (const id of save.discovered) {
    if (typeof id === "number") discNums.add(id);
  }

  let fallback: SmartHint | null = null;
  const brasilDirect: SmartHint[] = [];
  const immediateAll: SmartHint[] = [];

  // 1) Receitas imediatas em 1 passo
  for (const [k, c] of recipeMap.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    if (!discNums.has(a) || !discNums.has(b)) continue;
    if (discNums.has(c)) continue;
    const row = ITEMS[c];
    if (!row) continue;
    const hint: SmartHint = { a, b, result: c, resultCat: row[2] };
    if (row[2] === "brasil") {
      brasilDirect.push(hint);
    }
    if (!fallback) fallback = hint;
    immediateAll.push(hint);
  }

  if (preferBrasil) {
    if (brasilDirect.length > 0) {
      const picked = brasilDirect[save.discovered.length % brasilDirect.length] ?? brasilDirect[0]!;
      return { ...picked, brasilMode: "direct" };
    }

    // 2) Busca em 2 passos: qual resultado imediato destrava um item Brasil no passo seguinte?
    const neededToBrasil = new Map<number, number>(); // ingrediente faltante -> resultado Brasil
    for (const [k, c] of recipeMap.entries()) {
      if (discNums.has(c)) continue;
      const row = ITEMS[c];
      if (!row || row[2] !== "brasil") continue;
      const [sa, sb] = k.split("|");
      const a = Number(sa);
      const b = Number(sb);
      if (discNums.has(a) && !discNums.has(b) && !neededToBrasil.has(b)) {
        neededToBrasil.set(b, c);
      } else if (discNums.has(b) && !discNums.has(a) && !neededToBrasil.has(a)) {
        neededToBrasil.set(a, c);
      }
    }

    const twoStepHits: SmartHint[] = [];
    for (const cand of immediateAll) {
      const targetBr = neededToBrasil.get(cand.result);
      if (targetBr !== undefined) {
        twoStepHits.push({
          ...cand,
          brasilMode: "two-step",
          brasilTarget: targetBr,
        });
        if (twoStepHits.length >= 20) break;
      }
    }

    if (twoStepHits.length > 0) {
      return twoStepHits[save.discovered.length % twoStepHits.length] ?? twoStepHits[0]!;
    }

    if (immediateAll.length > 0) {
      const picked = immediateAll[save.discovered.length % immediateAll.length] ?? fallback;
      return picked ? { ...picked, brasilMode: "fallback" } : null;
    }
    return fallback ? { ...fallback, brasilMode: "fallback" } : null;
  }

  if (immediateAll.length === 0) return fallback;
  const pool = immediateAll.slice(0, 40);
  return pool[save.discovered.length % pool.length] ?? fallback;
}

// ---------- Desafio Diário 100% Offline (determinístico pela data) ----------

let _dailyPool: number[] | null = null;
function getDailyPool(): number[] {
  if (!_dailyPool) {
    _dailyPool = [];
    for (let i = 0; i < ITEMS.length; i++) {
      const row = ITEMS[i];
      if (!row) continue;
      const cost = row[3];
      if (cost >= 4 && cost <= 8) _dailyPool.push(i);
    }
  }
  return _dailyPool;
}

export function todayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getDailyChallenge(dateKey = todayDateKey()): { date: string; item: ItemInfo } {
  const pool = getDailyPool();
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = pool[(h >>> 0) % pool.length] ?? 12;
  return { date: dateKey, item: catalogItem(idx) };
}

// ---------- Conquistas ----------

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export function computeAchievements(save: SaveData): Achievement[] {
  const catalogCount = save.discovered.filter((x) => typeof x === "number").length;
  const organicCount = save.discovered.filter((x) => typeof x === "string").length;
  const brasilCount = save.discovered.filter(
    (x) => typeof x === "number" && ITEMS[x]?.[2] === "brasil",
  ).length;
  const cats = new Set<string>();
  for (const id of save.discovered) {
    cats.add(itemInfo(save, id).cat);
  }
  const dailyCount = save.dailyDone?.length ?? 0;

  return [
    {
      id: "first-fusion",
      title: "Primeira Faísca",
      desc: "Descubra seu primeiro elemento além dos 4 básicos.",
      emoji: "✨",
      unlocked: save.discovered.length >= 5,
      progress: Math.min(save.discovered.length - 4, 1),
      target: 1,
    },
    {
      id: "alchemist-25",
      title: "Aprendiz de Alquimista",
      desc: "Descubra 25 itens do catálogo.",
      emoji: "⚗️",
      unlocked: catalogCount >= 25,
      progress: Math.min(catalogCount, 25),
      target: 25,
    },
    {
      id: "alchemist-100",
      title: "Mestre das Fusões",
      desc: "Descubra 100 itens do catálogo.",
      emoji: "🔮",
      unlocked: catalogCount >= 100,
      progress: Math.min(catalogCount, 100),
      target: 100,
    },
    {
      id: "alchemist-500",
      title: "Arquiteto do Universo",
      desc: "Alcance 500 itens do catálogo.",
      emoji: "🌌",
      unlocked: catalogCount >= 500,
      progress: Math.min(catalogCount, 500),
      target: 500,
    },
    {
      id: "brasil-5",
      title: "Raiz Brasileira",
      desc: "Descubra 5 itens do Ramo Brasil.",
      emoji: "🇧🇷",
      unlocked: brasilCount >= 5,
      progress: Math.min(brasilCount, 5),
      target: 5,
    },
    {
      id: "brasil-25",
      title: "Orgulho Nacional",
      desc: "Descubra 25 itens do Ramo Brasil.",
      emoji: "🦜",
      unlocked: brasilCount >= 25,
      progress: Math.min(brasilCount, 25),
      target: 25,
    },
    {
      id: "organic-1",
      title: "Criação Única",
      desc: "Crie um item orgânico fora do catálogo.",
      emoji: "🌟",
      unlocked: organicCount >= 1,
      progress: Math.min(organicCount, 1),
      target: 1,
    },
    {
      id: "all-cats",
      title: "Explorador de Mundos",
      desc: "Descubra itens em pelo menos 8 categorias diferentes.",
      emoji: "🧭",
      unlocked: cats.size >= 8,
      progress: Math.min(cats.size, 8),
      target: 8,
    },
    {
      id: "daily-1",
      title: "Desafio Concluído",
      desc: "Complete um Desafio do Dia.",
      emoji: "🏆",
      unlocked: dailyCount >= 1,
      progress: Math.min(dailyCount, 1),
      target: 1,
    },
  ];
}
