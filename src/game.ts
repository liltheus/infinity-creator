// Motor do ∞ Infinity Creator ∞ v2.6: catálogo curado (10.050 itens append-only),
// fusão direcional (A -> B ≠ B -> A), multi-categorias, Ramo Murim & Cultivo,
// clássicos do Infinite Craft, operadores criativos (Humano/Céu/Ovo/Tempo/Amor/Tesouro) e 50 conquistas.
// Created by Mlos
import { ITEMS, RECIPES } from "./catalog";
import {
  CLEANUP_OVERRIDES,
  DIRECTED_RECIPES_V23,
  EXTRA_CATS_V23,
  ITEMS_V23,
  SYMMETRIC_RECIPES_V23,
} from "./expansion_v23";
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
  { id: "murim", label: "Murim & Cultivo", emoji: "🥋" },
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
  cats: string[];
  cost: number;
  generated: boolean;
}

// Catálogo unificado de 10.050 itens (índices 0..10002 preservados para saves v1–v2.5!)
export const ALL_ITEMS: [string, string, string, number][] = [
  ...ITEMS.map((row, idx): [string, string, string, number] => {
    const ov = CLEANUP_OVERRIDES[idx];
    if (!ov) return row;
    return [
      ov.name ?? row[0],
      ov.emoji ?? row[1],
      ov.cat ?? row[2],
      ov.cost ?? row[3],
    ];
  }),
  ...ITEMS_V23,
];

export const CATALOG_SIZE = ALL_ITEMS.length;
export const BASICS: ItemId[] = [0, 1, 2, 3];

// Mapa auxiliar de multi-categorias
function itemCats(index: number, primary: string): string[] {
  const extra = EXTRA_CATS_V23[index];
  if (!extra || extra.length === 0) return [primary];
  const out = [primary];
  for (const c of extra) {
    if (!out.includes(c)) out.push(c);
  }
  return out;
}

// Overrides curados de receitas incoerentes ou rotas essenciais (chave numérica menor|maior)
const RECIPE_OVERRIDES: Record<string, number> = {
  "24|30": 3619, // Pedra + Árvore -> 🪓 Machado (era Rocha!)
  "30|3619": 117, // Árvore + Machado -> 🌲 Madeira
  "57|1123": 1366, // Peixe + Espada -> 🐠 Peixe-Espada (era Farol!)
  "30|179": 212, // Árvore + Churrasco -> 🔥 Fogueira (era Amazônia!)
};

export function catalogItem(index: number): ItemInfo {
  const row = ALL_ITEMS[index] ?? ["Mistério", "✨", "abstratos", 99];
  return {
    id: index,
    name: row[0],
    emoji: row[1],
    cat: row[2],
    cats: itemCats(index, row[2]),
    cost: row[3],
    generated: false,
  };
}

// ---------- Mapas de receitas: simétricas (a|b) e direcionais (a>b) ----------

const recipeMap = new Map<string, number>();
const directedRecipeMap = new Map<string, number>();
const usageCount = new Map<number, number>();

function bumpUsage(a: number, b: number) {
  usageCount.set(a, (usageCount.get(a) ?? 0) + 1);
  if (b !== a) usageCount.set(b, (usageCount.get(b) ?? 0) + 1);
}

// 1) Receitas base (42.992 triplas)
for (let i = 0; i + 2 < RECIPES.length; i += 3) {
  const a = RECIPES[i] ?? 0;
  const b = RECIPES[i + 1] ?? 0;
  const c = RECIPES[i + 2] ?? 0;
  const k = a <= b ? `${a}|${b}` : `${b}|${a}`;
  recipeMap.set(k, RECIPE_OVERRIDES[k] ?? c);
  bumpUsage(a, b);
}

// 2) Overrides v2.1
for (const [k, res] of Object.entries(RECIPE_OVERRIDES)) {
  if (!recipeMap.has(k)) {
    recipeMap.set(k, res);
    const [sa, sb] = k.split("|");
    bumpUsage(Number(sa), Number(sb));
  }
}

// 3) Receitas simétricas da expansão v2.3 (prioridade sobre o dataset antigo para corrigir Vida/Animais!)
for (let i = 0; i + 2 < SYMMETRIC_RECIPES_V23.length; i += 3) {
  const a = SYMMETRIC_RECIPES_V23[i] ?? 0;
  const b = SYMMETRIC_RECIPES_V23[i + 1] ?? 0;
  const c = SYMMETRIC_RECIPES_V23[i + 2] ?? 0;
  const k = a <= b ? `${a}|${b}` : `${b}|${a}`;
  if (!recipeMap.has(k)) bumpUsage(a, b);
  recipeMap.set(k, c);
}

// 4) Receitas direcionais v2.3 (A -> B != B -> A)
for (let i = 0; i + 2 < DIRECTED_RECIPES_V23.length; i += 3) {
  const dragged = DIRECTED_RECIPES_V23[i] ?? 0;
  const target = DIRECTED_RECIPES_V23[i + 1] ?? 0;
  const result = DIRECTED_RECIPES_V23[i + 2] ?? 0;
  const dk = `${dragged}>${target}`;
  if (!directedRecipeMap.has(dk)) bumpUsage(dragged, target);
  directedRecipeMap.set(dk, result);
}

export const SYMMETRIC_RECIPE_COUNT = recipeMap.size;
export const DIRECTED_RECIPE_COUNT = directedRecipeMap.size;
export const RECIPE_COUNT = recipeMap.size + directedRecipeMap.size;

// IMPORTANTE (fix v2.1): ordenação NUMÉRICA para IDs do catálogo
export function pairKey(a: ItemId, b: ItemId): string {
  if (typeof a === "number" && typeof b === "number") {
    return a <= b ? `${a}|${b}` : `${b}|${a}`;
  }
  const sa = String(a);
  const sb = String(b);
  return sa <= sb ? `${sa}|${sb}` : `${sb}|${sa}`;
}

export function directedKey(dragged: ItemId, target: ItemId): string {
  return `${dragged}>${target}`;
}

export interface GeneratedItem {
  name: string;
  emoji: string;
  cat: string;
}

export interface BoardChip {
  uid: string;
  id: ItemId;
  x: number;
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
  // Campos opcionais v2 / v2.3 (100% retrocompatíveis com v1/v2!)
  boardCoords?: "world";
  hidden?: ItemId[];
  camera?: CameraState;
  dailyDone?: string[];
  directedDone?: string[];
  mirrorPairs?: string[];
  maxBoard?: number;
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
    directedDone: [],
    mirrorPairs: [],
    maxBoard: 4,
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
  const cat = g?.cat ?? "abstratos";
  return {
    id,
    name: g?.name ?? "Mistério",
    emoji: g?.emoji ?? "✨",
    cat,
    cats: [cat],
    cost: 99,
    generated: true,
  };
}

// ---------- Migração única ao carregar/importar save (retrocompatível v1/v2 -> v2.3) ----------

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
  murim: "🥋",
  "cultura-pop": "🎬",
  abstratos: "♾️",
  brasil: "🇧🇷",
};

export function migrateSave(raw: SaveData): SaveData {
  let changed = false;
  let board = raw.board;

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

  let generated = raw.generated;
  for (const [id, g] of Object.entries(raw.generated)) {
    if (!g.emoji) {
      if (generated === raw.generated) generated = { ...raw.generated };
      generated[id] = { ...g, emoji: CAT_EMOJI[g.cat] ?? "✨" };
      changed = true;
    }
  }

  if (
    !changed &&
    raw.boardCoords === "world" &&
    Array.isArray(raw.hidden) &&
    Array.isArray(raw.dailyDone) &&
    Array.isArray(raw.directedDone) &&
    Array.isArray(raw.mirrorPairs) &&
    typeof raw.maxBoard === "number"
  ) {
    return raw;
  }

  return {
    ...raw,
    boardCoords: "world",
    board,
    generated,
    hidden: Array.isArray(raw.hidden) ? raw.hidden : [],
    dailyDone: Array.isArray(raw.dailyDone) ? raw.dailyDone : [],
    directedDone: Array.isArray(raw.directedDone) ? raw.directedDone : [],
    mirrorPairs: Array.isArray(raw.mirrorPairs) ? raw.mirrorPairs : [],
    maxBoard: Math.max(typeof raw.maxBoard === "number" ? raw.maxBoard : 0, board.length),
    camera: raw.camera ?? { x: 0, y: 0, zoom: 1 },
  };
}

// ---------- Combinação Direcional (draggedId -> targetId) ----------

export interface CombineResult {
  save: SaveData;
  resultId: ItemId | null;
  isNew: boolean;
  fromCatalog: boolean;
  fromOrganic: boolean;
  isDirected: boolean;
  isMirrorDiscovery: boolean;
  hasUndiscoveredMirror: boolean;
  noMatch: boolean;
}

export function combine(
  save: SaveData,
  draggedId: ItemId,
  targetId: ItemId,
): CombineResult {
  const dKey = directedKey(draggedId, targetId);
  const symKey = pairKey(draggedId, targetId);
  const revKey = directedKey(targetId, draggedId);

  let resultId: ItemId | undefined;
  let fromCatalog = false;
  let fromOrganic = false;
  let isDirected = false;
  let generated = save.generated;
  let cache = save.cache;

  // 1) Receita direcional exata (A -> B != B -> A)
  if (typeof draggedId === "number" && typeof targetId === "number") {
    const dHit = directedRecipeMap.get(dKey);
    if (dHit !== undefined) {
      resultId = dHit;
      fromCatalog = true;
      isDirected = true;
    } else {
      // 2) Receita simétrica curada
      const sHit = recipeMap.get(symKey);
      if (sHit !== undefined) {
        resultId = sHit;
        fromCatalog = true;
      }
    }
  }

  // 3) Cache prévio (checa direcional primeiro, depois simétrico legado)
  if (resultId === undefined) {
    const cachedId = save.cache[dKey] ?? save.cache[symKey];
    if (cachedId !== undefined) {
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
  }

  // 4) Motor semântico orgânico (usa dKey para preservar ordem)
  if (resultId === undefined) {
    const infoA = itemInfo(save, draggedId);
    const infoB = itemInfo(save, targetId);
    const taken = new Set<string>();
    for (const id of save.discovered) {
      taken.add(normStr(itemInfo(save, id).name));
    }

    const organic = resolveOrganicFusion(infoA, infoB, dKey, taken);
    if (!organic) {
      return {
        save,
        resultId: null,
        isNew: false,
        fromCatalog: false,
        fromOrganic: false,
        isDirected: false,
        isMirrorDiscovery: false,
        hasUndiscoveredMirror: false,
        noMatch: true,
      };
    }

    if (organic.kind === "catalog") {
      resultId = organic.catalogId;
      fromCatalog = true;
      cache = { ...save.cache, [dKey]: resultId };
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
      cache = { ...save.cache, [dKey]: organic.id };
    }
  }

  const prevDirected = save.directedDone ?? [];
  const nextDirected =
    isDirected && !prevDirected.includes(dKey)
      ? [...prevDirected, dKey]
      : prevDirected;

  const prevMirrors = save.mirrorPairs ?? [];
  let isMirrorDiscovery = false;
  let nextMirrors = prevMirrors;
  if (draggedId !== targetId) {
    const revRes = save.tried[revKey];
    if (
      revRes !== undefined &&
      revRes !== resultId &&
      !prevMirrors.includes(symKey)
    ) {
      isMirrorDiscovery = true;
      nextMirrors = [...prevMirrors, symKey];
    }
  }

  const isNew = !save.discovered.includes(resultId);
  // Detecta se inverter a ordem (targetId -> draggedId) gera um resultado diferente ainda não testado!
  let hasUndiscoveredMirror = false;
  if (
    draggedId !== targetId &&
    !isMirrorDiscovery &&
    !prevMirrors.includes(symKey) &&
    typeof draggedId === "number" &&
    typeof targetId === "number" &&
    save.tried[revKey] === undefined
  ) {
    const revHit = directedRecipeMap.get(revKey) ?? recipeMap.get(symKey);
    if (revHit !== undefined && revHit !== resultId) {
      hasUndiscoveredMirror = true;
    }
  }
  const next: SaveData = {
    ...save,
    generated,
    cache,
    tried: { ...save.tried, [dKey]: resultId },
    discovered: isNew ? [...save.discovered, resultId] : save.discovered,
    directedDone: nextDirected,
    mirrorPairs: nextMirrors,
  };

  return {
    save: next,
    resultId,
    isNew,
    fromCatalog,
    fromOrganic,
    isDirected,
    isMirrorDiscovery,
    hasUndiscoveredMirror,
    noMatch: false,
  };
}

// ---------- Receitas conhecidas & estatísticas ----------

export function knownParents(
  save: SaveData,
  id: ItemId,
): { a: ItemId; b: ItemId; directed: boolean }[] {
  const out: { a: ItemId; b: ItemId; directed: boolean }[] = [];
  const parse = (s: string | undefined): ItemId =>
    s !== undefined && /^\d+$/.test(s) ? Number(s) : (s ?? "");

  for (const [key, result] of Object.entries(save.tried)) {
    if (result !== id) continue;
    if (key.includes(">")) {
      const [sa, sb] = key.split(">");
      const a = parse(sa);
      const b = parse(sb);
      const isDir =
        typeof a === "number" &&
        typeof b === "number" &&
        directedRecipeMap.has(key);
      out.push({ a, b, directed: isDir });
    } else {
      const [sa, sb] = key.split("|");
      out.push({ a: parse(sa), b: parse(sb), directed: false });
    }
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

// ---------- Índice de adjacência preguiçoso para Dica do Desafio (BFS exato!) ----------

interface GraphEdge {
  a: number;
  b: number;
  result: number;
  directed: boolean;
}

let _forwardAdj: GraphEdge[][] | null = null;
function getForwardAdj(): GraphEdge[][] {
  if (_forwardAdj) return _forwardAdj;
  const adj: GraphEdge[][] = Array.from({ length: CATALOG_SIZE }, () => []);
  for (const [k, c] of directedRecipeMap.entries()) {
    const [sa, sb] = k.split(">");
    const a = Number(sa);
    const b = Number(sb);
    const edge: GraphEdge = { a, b, result: c, directed: true };
    adj[a]?.push(edge);
    if (b !== a) adj[b]?.push(edge);
  }
  for (const [k, c] of recipeMap.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    if (directedRecipeMap.has(`${a}>${b}`) && directedRecipeMap.has(`${b}>${a}`)) {
      continue;
    }
    const edge: GraphEdge = { a, b, result: c, directed: false };
    adj[a]?.push(edge);
    if (b !== a) adj[b]?.push(edge);
  }
  _forwardAdj = adj;
  return adj;
}

// ---------- Dica Inteligente (Geral · Ramo Brasil · Rumo ao Desafio do Dia) ----------

export type HintMode = "general" | "brasil" | "daily";

export interface SmartHint {
  a: number;
  b: number;
  result: number;
  resultCat: string;
  directed: boolean;
  hintMode?: HintMode;
  brasilMode?: "direct" | "two-step" | "fallback";
  brasilTarget?: number;
  stepsToTarget?: number;
  dailyTarget?: number;
}

function findImmediateCandidates(discNums: Set<number>): SmartHint[] {
  const seenKey = new Set<string>();
  const out: SmartHint[] = [];

  for (const [k, c] of directedRecipeMap.entries()) {
    const [sa, sb] = k.split(">");
    const a = Number(sa);
    const b = Number(sb);
    if (!discNums.has(a) || !discNums.has(b) || discNums.has(c)) continue;
    const row = ALL_ITEMS[c];
    if (!row) continue;
    seenKey.add(k);
    out.push({ a, b, result: c, resultCat: row[2], directed: true });
  }

  for (const [k, c] of recipeMap.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    if (!discNums.has(a) || !discNums.has(b) || discNums.has(c)) continue;
    // Pula se o par exato (a>b) estiver sobrescrito por uma receita direcional diferente
    const dOverride = directedRecipeMap.get(`${a}>${b}`);
    if (dOverride !== undefined && dOverride !== c) continue;
    const row = ALL_ITEMS[c];
    if (!row) continue;
    if (!seenKey.has(`${a}>${b}`)) {
      out.push({ a, b, result: c, resultCat: row[2], directed: false });
    }
  }
  return out;
}

function isItemInCategory(id: number, catId: string): boolean {
  const row = ALL_ITEMS[id];
  if (!row) return false;
  if (row[2] === catId) return true;
  return EXTRA_CATS_V23[id]?.includes(catId) ?? false;
}

let _dailyPlanCache: { targetId: number; parentEdge: (GraphEdge | null)[] } | null = null;

function collectMissingTree(
  targetId: number,
  parentEdge: (GraphEdge | null)[],
  discNums: Set<number>,
): Set<number> | null {
  const missing = new Set<number>();
  const visiting = new Set<number>();
  const stack: { id: number; done: boolean }[] = [{ id: targetId, done: false }];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (discNums.has(cur.id)) continue;
    if (cur.done) {
      visiting.delete(cur.id);
      missing.add(cur.id);
      continue;
    }
    if (missing.has(cur.id)) continue;
    if (visiting.has(cur.id)) return null; // ciclo
    const pe = parentEdge[cur.id];
    if (!pe) return null; // árvore quebrada
    visiting.add(cur.id);
    stack.push({ id: cur.id, done: true });
    if (!discNums.has(pe.a)) stack.push({ id: pe.a, done: false });
    if (!discNums.has(pe.b)) stack.push({ id: pe.b, done: false });
  }
  return missing;
}

function buildHintFromPlan(
  targetId: number,
  parentEdge: (GraphEdge | null)[],
  discNums: Set<number>,
  missing: Set<number>,
): SmartHint | null {
  for (const node of missing) {
    const pe = parentEdge[node];
    if (!pe) continue;
    if (discNums.has(pe.a) && discNums.has(pe.b)) {
      const row = ALL_ITEMS[pe.result];
      if (!row) continue;
      return {
        a: pe.a,
        b: pe.b,
        result: pe.result,
        resultCat: row[2],
        directed: pe.directed,
        hintMode: "daily",
        stepsToTarget: missing.size,
        dailyTarget: targetId,
      };
    }
  }
  return null;
}

export function findSmartHint(
  save: SaveData,
  modeOrBrasil: HintMode | boolean = "general",
  dailyTargetId?: number,
): SmartHint | null {
  const mode: HintMode =
    typeof modeOrBrasil === "boolean"
      ? modeOrBrasil
        ? "brasil"
        : "general"
      : modeOrBrasil;

  const discNums = new Set<number>();
  for (const id of save.discovered) {
    if (typeof id === "number") discNums.add(id);
  }

  // Modo 3: 🎯 Rumo ao Desafio do Dia (plano estável: sempre reduz -1 passo por fusão, nunca sobe!)
  if (mode === "daily" && dailyTargetId !== undefined && dailyTargetId >= 0 && dailyTargetId < CATALOG_SIZE) {
    if (!discNums.has(dailyTargetId)) {
      // 1) Verifica o plano já salvo para este alvo (evita que a árvore troque e o contador suba!)
      let cachedMissing: Set<number> | null = null;
      if (_dailyPlanCache && _dailyPlanCache.targetId === dailyTargetId) {
        cachedMissing = collectMissingTree(dailyTargetId, _dailyPlanCache.parentEdge, discNums);
      }

      // 2) Roda BFS do estado atual para achar a árvore (ou um atalho menor!)
      const adj = getForwardAdj();
      const dist = new Int32Array(CATALOG_SIZE).fill(-1);
      const parentEdge: (GraphEdge | null)[] = new Array(CATALOG_SIZE).fill(null);
      const unlocked = new Uint8Array(CATALOG_SIZE);
      const queue: number[] = [];

      for (const id of discNums) {
        if (id >= 0 && id < CATALOG_SIZE) {
          dist[id] = 0;
          unlocked[id] = 1;
          queue.push(id);
        }
      }

      let found = false;
      let head = 0;
      while (head < queue.length) {
        const u = queue[head++]!;
        const edges = adj[u];
        if (!edges) continue;
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i]!;
          if (!unlocked[e.a] || !unlocked[e.b]) continue;
          if (!e.directed) {
            const ov = directedRecipeMap.get(`${e.a}>${e.b}`);
            if (ov !== undefined && ov !== e.result) continue;
          }
          if (dist[e.result] !== -1) continue;
          dist[e.result] = Math.max(dist[e.a]!, dist[e.b]!) + 1;
          parentEdge[e.result] = e;
          unlocked[e.result] = 1;
          queue.push(e.result);
          if (e.result === dailyTargetId) {
            found = true;
            break;
          }
        }
        if (found) break;
      }

      const freshMissing = found
        ? collectMissingTree(dailyTargetId, parentEdge, discNums)
        : null;

      // Usa o plano com MENOR número de fusões reais (nunca troca por um plano maior!)
      if (
        cachedMissing &&
        _dailyPlanCache &&
        (!freshMissing || cachedMissing.size <= freshMissing.size)
      ) {
        const h = buildHintFromPlan(
          dailyTargetId,
          _dailyPlanCache.parentEdge,
          discNums,
          cachedMissing,
        );
        if (h) return h;
      }
      if (freshMissing) {
        _dailyPlanCache = { targetId: dailyTargetId, parentEdge };
        const h = buildHintFromPlan(dailyTargetId, parentEdge, discNums, freshMissing);
        if (h) return h;
      }
    }
  }

  const immediateAll = findImmediateCandidates(discNums);
  const fallback = immediateAll[0] ?? null;

  // Modo 2: 🇧🇷 Ramo Brasil (direta ou ponte em 2 passos)
  if (mode === "brasil") {
    const brasilDirect = immediateAll.filter((h) => isItemInCategory(h.result, "brasil"));
    if (brasilDirect.length > 0) {
      const picked = brasilDirect[save.discovered.length % brasilDirect.length] ?? brasilDirect[0]!;
      return { ...picked, hintMode: "brasil", brasilMode: "direct" };
    }

    const neededToBrasil = new Map<number, number>();
    for (const [k, c] of recipeMap.entries()) {
      if (discNums.has(c) || !isItemInCategory(c, "brasil")) continue;
      const [sa, sb] = k.split("|");
      const a = Number(sa);
      const b = Number(sb);
      if (discNums.has(a) && !discNums.has(b) && !neededToBrasil.has(b)) {
        neededToBrasil.set(b, c);
      } else if (discNums.has(b) && !discNums.has(a) && !neededToBrasil.has(a)) {
        neededToBrasil.set(a, c);
      }
    }
    for (const [k, c] of directedRecipeMap.entries()) {
      if (discNums.has(c) || !isItemInCategory(c, "brasil")) continue;
      const [sa, sb] = k.split(">");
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
          hintMode: "brasil",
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
      return picked ? { ...picked, hintMode: "brasil", brasilMode: "fallback" } : null;
    }
    return fallback ? { ...fallback, hintMode: "brasil", brasilMode: "fallback" } : null;
  }

  // Modo 1: Geral (destaca direcionais quando disponíveis)
  if (immediateAll.length === 0) return null;
  const directedPool = immediateAll.filter((h) => h.directed);
  if (directedPool.length > 0 && save.discovered.length % 3 === 0) {
    return {
      ...directedPool[save.discovered.length % directedPool.length]!,
      hintMode: "general",
    };
  }
  const pool = immediateAll.slice(0, 60);
  return {
    ...(pool[save.discovered.length % pool.length] ?? fallback!),
    hintMode: "general",
  };
}

// ---------- Desafio Diário 100% Offline (determinístico pela data) ----------

let _dailyPool: number[] | null = null;
const DAILY_EXCLUDE_RX = /^Refri\b|\bCítrico$|\bde Lava$|\bPunk\b/i;
function getDailyPool(): number[] {
  if (!_dailyPool) {
    _dailyPool = [];
    for (let i = 0; i < ALL_ITEMS.length; i++) {
      const row = ALL_ITEMS[i];
      if (!row) continue;
      const [name, , , cost] = row;
      if (cost >= 4 && cost <= 8 && !DAILY_EXCLUDE_RX.test(name)) {
        _dailyPool.push(i);
      }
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

export function getDailyChallenge(
  dateKey = todayDateKey(),
): { date: string; item: ItemInfo } {
  const pool = getDailyPool();
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = pool[(h >>> 0) % pool.length] ?? 12;
  return { date: dateKey, item: catalogItem(idx) };
}

function dateKeyToDayNum(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return NaN;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Calcula sequência atual e recorde do Desafio do Dia (100% offline, sem números falsos!). */
export function computeDailyStreak(
  dailyDone: string[] | undefined,
  todayKey = todayDateKey(),
): { current: number; best: number } {
  if (!dailyDone || dailyDone.length === 0) return { current: 0, best: 0 };
  const days = [...new Set(dailyDone.map(dateKeyToDayNum).filter((n) => Number.isFinite(n)))].sort(
    (a, b) => a - b,
  );
  if (days.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (days[i]! === days[i - 1]! + 1) {
      run++;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  const todayNum = dateKeyToDayNum(todayKey);
  const lastDay = days[days.length - 1]!;
  if (!Number.isFinite(todayNum) || lastDay < todayNum - 1) {
    return { current: 0, best };
  }

  // Conta dias consecutivos terminando no último dia válido (hoje ou ontem)
  let current = 1;
  for (let i = days.length - 1; i > 0; i--) {
    if (days[i]! === days[i - 1]! + 1) current++;
    else break;
  }
  return { current, best };
}

/** Calcula passos mínimos exatos via BFS do estado atual até o alvo do Desafio do Dia. */
export function getDailyMinSteps(save: SaveData, dailyTargetId: number): number | null {
  if (save.discovered.includes(dailyTargetId)) return 0;
  const h = findSmartHint(save, "daily", dailyTargetId);
  return h?.stepsToTarget ?? null;
}

// ---------- 50 Conquistas agrupadas ----------

export type AchievementGroup =
  | "escala"
  | "brasil"
  | "murim"
  | "direcional"
  | "temas"
  | "maestria";

export const ACHIEVEMENT_GROUPS: { id: AchievementGroup; label: string; emoji: string }[] = [
  { id: "escala", label: "Escala", emoji: "📈" },
  { id: "brasil", label: "Brasil", emoji: "🇧🇷" },
  { id: "murim", label: "Murim", emoji: "🥋" },
  { id: "direcional", label: "Direcional", emoji: "🔄" },
  { id: "temas", label: "Temas", emoji: "🧭" },
  { id: "maestria", label: "Maestria", emoji: "⭐" },
];

export interface Achievement {
  id: string;
  group: AchievementGroup;
  title: string;
  desc: string;
  emoji: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

function makeAch(
  id: string,
  group: AchievementGroup,
  title: string,
  desc: string,
  emoji: string,
  value: number,
  target: number,
): Achievement {
  return {
    id,
    group,
    title,
    desc,
    emoji,
    unlocked: value >= target,
    progress: Math.min(Math.max(0, value), target),
    target,
  };
}

export function computeAchievements(save: SaveData): Achievement[] {
  const discInfos = save.discovered.map((x) => itemInfo(save, x));
  const catalogCount = discInfos.filter((x) => !x.generated).length;
  const organicCount = discInfos.filter((x) => x.generated).length;
  const triedCount = Object.keys(save.tried).length;
  const dailyCount = save.dailyDone?.length ?? 0;
  const directedCount = save.directedDone?.length ?? 0;
  const mirrorCount = save.mirrorPairs?.length ?? 0;
  const peakBoard = Math.max(save.board.length, save.maxBoard ?? 0);

  const byCat = new Map<string, number>();
  const discNormNames = new Set<string>();
  for (const info of discInfos) {
    discNormNames.add(normStr(info.name));
    for (const c of info.cats) {
      byCat.set(c, (byCat.get(c) ?? 0) + 1);
    }
  }
  const hasName = (name: string) => (discNormNames.has(normStr(name)) ? 1 : 0);
  const countCat = (c: string) => byCat.get(c) ?? 0;
  const catsCount = byCat.size;

  const brasilCount = countCat("brasil");
  const murimCount = countCat("murim");
  const animaisCount = countCat("animais");
  const comidaCount = countCat("comida");
  const lugaresCount = countCat("lugares");
  const marCount = countCat("mar");
  const espacoCount = countCat("espaco");
  const techCount = countCat("tecnologia");
  const popCount = countCat("cultura-pop");
  const sobrenatCount = countCat("sobrenatural");

  const list: Achievement[] = [
    // ---- ESCALA (10) ----
    makeAch("first-fusion", "escala", "Primeira Faísca", "Descubra seu 1º elemento além dos 4 básicos.", "✨", save.discovered.length - 4, 1),
    makeAch("scale-10", "escala", "Curioso Alquimista", "Descubra 10 itens do catálogo.", "🧪", catalogCount, 10),
    makeAch("alchemist-25", "escala", "Aprendiz de Alquimista", "Descubra 25 itens do catálogo.", "⚗️", catalogCount, 25),
    makeAch("scale-50", "escala", "Colecionador de Essências", "Descubra 50 itens do catálogo.", "🧴", catalogCount, 50),
    makeAch("alchemist-100", "escala", "Mestre das Fusões", "Descubra 100 itens do catálogo.", "🔮", catalogCount, 100),
    makeAch("scale-250", "escala", "Forjador de Mundos", "Descubra 250 itens do catálogo.", "🔥", catalogCount, 250),
    makeAch("alchemist-500", "escala", "Arquiteto do Universo", "Alcance 500 itens do catálogo.", "🌌", catalogCount, 500),
    makeAch("scale-1000", "escala", "Milhar Cósmico", "Alcance 1.000 itens descobertos.", "💫", catalogCount, 1000),
    makeAch("scale-2500", "escala", "Sábio do Laboratório", "Alcance 2.500 itens descobertos.", "📚", catalogCount, 2500),
    makeAch("scale-5000", "escala", "Lenda do Infinito", `Alcance 5.000 itens dos ${CATALOG_SIZE.toLocaleString("pt-BR")} do catálogo!`, "♾️", catalogCount, 5000),

    // ---- BRASIL (8) ----
    makeAch("brasil-1", "brasil", "Alô, Brasil!", "Descubra seu 1º item do Ramo Brasil.", "🇧🇷", brasilCount, 1),
    makeAch("brasil-5", "brasil", "Raiz Brasileira", "Descubra 5 itens do Ramo Brasil.", "🌿", brasilCount, 5),
    makeAch("brasil-15", "brasil", "Turista Nacional", "Descubra 15 itens do Ramo Brasil.", "🗺️", brasilCount, 15),
    makeAch("brasil-25", "brasil", "Orgulho Nacional", "Descubra 25 itens do Ramo Brasil.", "🦜", brasilCount, 25),
    makeAch("brasil-50", "brasil", "Alma Tupiniquim", "Descubra 50 itens do Ramo Brasil.", "🥁", brasilCount, 50),
    makeAch("brasil-100", "brasil", "Enciclopédia do Brasil", "Descubra 100 itens do Ramo Brasil.", "🏆", brasilCount, 100),
    makeAch("brasil-folclore", "brasil", "Lenda da Mata", "Descubra Saci, Curupira, Iara ou Boitatá.", "🐍", hasName("Saci") + hasName("Curupira") + hasName("Iara") + hasName("Boitatá"), 1),
    makeAch("brasil-amazonia", "brasil", "Coração Verde", "Descubra a Amazônia e a Feijoada.", "🍲", hasName("Amazônia") + hasName("Feijoada"), 2),

    // ---- MURIM & CULTIVO (10) ----
    makeAch("murim-1", "murim", "Primeiro Passo no Murim", "Descubra seu 1º item de Murim & Cultivo.", "🥋", murimCount, 1),
    makeAch("murim-qi", "murim", "Despertar do Qi", "Descubra o Qi.", "💫", hasName("Qi"), 1),
    makeAch("murim-cultivador", "murim", "Início do Cultivo", "Torne-se um Cultivador.", "🧘", hasName("Cultivador"), 1),
    makeAch("murim-10", "murim", "Discípulo da Seita", "Descubra 10 itens de Murim & Cultivo.", "🏯", murimCount, 10),
    makeAch("murim-25", "murim", "Espadachim Errante", "Descubra 25 itens de Murim & Cultivo.", "🗡️", murimCount, 25),
    makeAch("murim-50", "murim", "Ancião do Pavilhão", "Descubra 50 itens de Murim & Cultivo.", "📜", murimCount, 50),
    makeAch("murim-100", "murim", "Patriarca Imortal", "Descubra 100 itens de Murim & Cultivo.", "👑", murimCount, 100),
    makeAch("murim-nuvem", "murim", "Rei Macaco dos Céus", "Descubra a lendária Nuvem Voadora.", "☁️", hasName("Nuvem Voadora"), 1),
    makeAch("murim-tribulacao", "murim", "Sobrevivente da Tribulação", "Desencadeie a Tribulação Celestial.", "⛈️", hasName("Tribulação Celestial"), 1),
    makeAch("murim-dragao", "murim", "Domador de Dragões", "Descubra Dragão da Tempestade ou Dragão de Jade.", "🐉", hasName("Dragão da Tempestade") + hasName("Dragão de Jade"), 1),

    // ---- DIRECIONAL (8) ----
    makeAch("dir-1", "direcional", "A Ordem Importa!", "Faça sua 1ª fusão direcional (A → B).", "➡️", directedCount, 1),
    makeAch("dir-5", "direcional", "Coreógrafo de Fusões", "Faça 5 fusões direcionais distintas.", "🔀", directedCount, 5),
    makeAch("dir-15", "direcional", "Mestre da Sequência", "Faça 15 fusões direcionais distintas.", "🎯", directedCount, 15),
    makeAch("dir-30", "direcional", "Arquiteto Vetorial", "Faça 30 fusões direcionais distintas.", "🧭", directedCount, 30),
    makeAch("mirror-1", "direcional", "Par Espelho!", "Teste A → B e B → A e obtenha resultados diferentes.", "🔄", mirrorCount, 1),
    makeAch("mirror-5", "direcional", "Alquimia Reversa", "Descubra 5 pares espelho (A→B ≠ B→A).", "🪞", mirrorCount, 5),
    makeAch("mirror-15", "direcional", "Yin e Yang da Ordem", "Descubra 15 pares espelho diferentes.", "☯️", mirrorCount, 15),
    makeAch("dir-fervente", "direcional", "Fogo na Água", "Crie Água Fervente (Fogo → Água).", "♨️", hasName("Água Fervente"), 1),

    // ---- TEMAS (8) ----
    makeAch("tema-animal-1", "temas", "Primeiro Animal", "Descubra seu 1º item na categoria Animais.", "🐾", animaisCount, 1),
    makeAch("tema-animal-25", "temas", "Guardião da Fauna", "Descubra 25 Animais.", "🦁", animaisCount, 25),
    makeAch("tema-comida-10", "temas", "Chef da Bancada", "Descubra 10 Comidas.", "🍽️", comidaCount, 10),
    makeAch("tema-lugares-15", "temas", "Viajante do Atlas", "Descubra 15 Lugares.", "🗺️", lugaresCount, 15),
    makeAch("tema-mar-20", "temas", "Navegador dos Sete Mares", "Descubra 20 itens de Mar e monstros.", "⛵", marCount, 20),
    makeAch("tema-espaco-15", "temas", "Astrônomo Galáctico", "Descubra 15 itens de Espaço.", "🚀", espacoCount, 15),
    makeAch("tema-tech-20", "temas", "Engenheiro do Futuro", "Descubra 20 itens de Tecnologia.", "🤖", techCount, 20),
    makeAch("tema-pop-sob", "temas", "Místico & Pop", "Descubra 10 itens de Cultura Pop e 10 Sobrenaturais.", "🎬", Math.min(popCount, 10) + Math.min(sobrenatCount, 10), 20),

    // ---- MAESTRIA (6) ----
    makeAch("organic-1", "maestria", "Criação Única", "Crie 1 item orgânico fora do catálogo.", "🌟", organicCount, 1),
    makeAch("organic-5", "maestria", "Alquimista Criativo", "Crie 5 itens orgânicos únicos.", "✨", organicCount, 5),
    makeAch("all-cats", "maestria", "Explorador de Mundos", "Descubra itens em pelo menos 10 categorias.", "🧭", catsCount, 10),
    makeAch("daily-1", "maestria", "Desafio Concluído", "Complete 1 Desafio do Dia.", "🏆", dailyCount, 1),
    makeAch("tried-100", "maestria", "Laboratório Ativo", "Registre 100 combinações testadas neste slot.", "🔬", triedCount, 100),
    makeAch("board-15", "maestria", "Mesa Lotada", "Reúna 15 chips ao mesmo tempo na área.", "🧩", peakBoard, 15),
  ];

  return list;
}
