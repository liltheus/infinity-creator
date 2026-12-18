// Motor do ∞ Infinity Creator ∞: catálogo curado, receitas determinísticas,
// gerador por regras para pares fora do catálogo e formato do save.
import { ITEMS, RECIPES } from "./catalog";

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

// Id de item: índice no catálogo (number) ou "g:<slug>" para item gerado.
export type ItemId = number | string;

export interface ItemInfo {
  id: ItemId;
  name: string;
  emoji: string;
  cat: string;
  cost: number; // profundidade no catálogo; gerados = 99
  generated: boolean;
}

export const CATALOG_SIZE = ITEMS.length;
// Os 4 básicos são os primeiros itens do catálogo, nesta ordem.
export const BASICS: ItemId[] = [0, 1, 2, 3];

export function catalogItem(index: number): ItemInfo {
  const row = ITEMS[index] ?? ["✨", "Mistério", "abstratos", 99];
  return {
    id: index,
    name: row[0],
    emoji: row[1],
    cat: row[2],
    cost: row[3],
    generated: false,
  };
}

// Mapa par -> resultado, construído uma vez.
const recipeMap = new Map<string, number>();
for (let i = 0; i + 2 < RECIPES.length; i += 3) {
  const a = RECIPES[i] ?? 0;
  const b = RECIPES[i + 1] ?? 0;
  const c = RECIPES[i + 2] ?? 0;
  recipeMap.set(a <= b ? `${a}|${b}` : `${b}|${a}`, c);
}
export const RECIPE_COUNT = recipeMap.size;

export function pairKey(a: ItemId, b: ItemId): string {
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
  x: number; // 0..1 relativo à área
  y: number;
}

export interface SaveData {
  v: 1;
  discovered: ItemId[]; // ordem de descoberta
  generated: Record<string, GeneratedItem>;
  cache: Record<string, ItemId>; // par fora do catálogo -> resultado gerado
  tried: Record<string, ItemId>; // todo par já combinado -> resultado
  board: BoardChip[];
}

export function freshSave(): SaveData {
  return {
    v: 1,
    discovered: [...BASICS],
    generated: {},
    cache: {},
    tried: {},
    board: BASICS.map((id, i) => ({
      uid: `b${i}`,
      id,
      x: 0.24 + (i % 2) * 0.52,
      y: 0.3 + Math.floor(i / 2) * 0.34,
    })),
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

// ---------- Gerador determinístico para pares fora do catálogo ----------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const CAT_ADJECTIVES: Record<string, string[]> = {
  natureza: ["Selvagem", "Verde", "Ancestral", "Florescente"],
  mar: ["Marinho", "Abissal", "das Marés", "Oceânico"],
  animais: ["Feroz", "Selvagem", "Alado", "Noturno"],
  comida: ["Gourmet", "Apimentado", "Dourado", "da Casa"],
  lugares: ["Perdido", "Distante", "Secreto", "Lendário"],
  cidade: ["Urbano", "Metropolitano", "Moderno", "de Neon"],
  tecnologia: ["Robótico", "Digital", "Quântico", "Turbo"],
  espaco: ["Cósmico", "Estelar", "Galáctico", "Orbital"],
  sobrenatural: ["Místico", "Amaldiçoado", "Espectral", "Arcano"],
  "cultura-pop": ["Icônico", "Cult", "Remix", "Edição Especial"],
  abstratos: ["Infinito", "Eterno", "Impossível", "Absoluto"],
  brasil: ["Tropical", "do Brasil", "Carnavalesco", "Amazônico"],
};

// Último recurso, quando nem o nome nem os pais dizem o tema: um emoji
// representativo da categoria (sem sorteio fora do tema).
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

// Palavras de enfeite que o gerador cola no nome (Rei, Mega, Lendário,
// adjetivos de categoria…). Elas não são o tema: "Rei Fogo" é fogo 🔥,
// não coroa; "Mega Boneco de Neve Lendário" é boneco de neve ☃️.
const NAME_MODIFIERS = new Set([
  "rei", "rainha", "mega", "grande", "gigante", "supremo", "suprema",
  "lendario", "lendaria", "mistico", "mistica", "infinito", "infinita",
  "eterno", "eterna", "absoluto", "absoluta", "impossivel",
  // adjetivos de CAT_ADJECTIVES
  "selvagem", "verde", "ancestral", "florescente", "marinho", "abissal",
  "mares", "oceanico", "feroz", "alado", "noturno", "gourmet",
  "apimentado", "dourado", "casa", "perdido", "distante", "secreto",
  "urbano", "metropolitano", "moderno", "neon", "robotico", "digital",
  "quantico", "turbo", "cosmico", "estelar", "galactico", "orbital",
  "amaldicoado", "espectral", "arcano", "iconico", "cult", "remix",
  "edicao", "especial", "tropical", "brasil", "carnavalesco", "amazonico",
]);

// Temas que podem aparecer no nome sem ser item do catálogo.
const THEME_WORDS: Record<string, string> = {
  portal: "🌀",
  robo: "🤖",
  nave: "🚀",
  morte: "💀",
  fantasma: "👻",
  magia: "🔮",
  dragao: "🐉",
  neve: "❄️",
  gelo: "🧊",
  fogo: "🔥",
  agua: "💧",
  vento: "🌬️",
  terra: "🌍",
};

let _catalogEmojiByName: Map<string, string> | null = null;
function catalogEmojiByName(): Map<string, string> {
  if (!_catalogEmojiByName) {
    _catalogEmojiByName = new Map();
    for (const row of ITEMS) {
      const key = normalize(row[0]);
      if (!_catalogEmojiByName.has(key)) _catalogEmojiByName.set(key, row[1]);
    }
  }
  return _catalogEmojiByName;
}

// Emoji pelo tema do item gerado: o nome dele é montado a partir dos pais
// ("Rei Fogo", "Erupção de Tornado Lendário de Poeira"), então o primeiro
// item do catálogo que aparece no nome — pulando os enfeites — manda no
// emoji. Sem match no nome, herda do pai citado; sem pai, da categoria.
export function thematicEmoji(
  name: string,
  cat: string,
  parents: ItemInfo[] = [],
): string {
  const tokens = normalize(name).split(/[^a-z0-9]+/).filter(Boolean);
  const byName = catalogEmojiByName();
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (NAME_MODIFIERS.has(token)) continue;
    // Frase mais longa primeiro: "boneco de neve" antes de "boneco"/"neve".
    for (let len = Math.min(4, tokens.length - i); len >= 1; len--) {
      const emoji = byName.get(tokens.slice(i, i + len).join(" "));
      if (emoji) return emoji;
    }
    const themed = THEME_WORDS[token];
    if (themed) return themed;
  }
  const normalizedName = normalize(name);
  const cited = parents.find((p) => normalizedName.includes(normalize(p.name)));
  if (cited && cited.emoji !== "✨") return cited.emoji;
  const parent = parents.find((p) => p.emoji && p.emoji !== "✨");
  if (parent) return parent.emoji;
  return CAT_EMOJI[cat] ?? "✨";
}

// Corrige o emoji dos itens gerados já existentes no save (gerados antes
// desta regra pegavam emoji sorteado da categoria). Só o emoji muda:
// nomes, categorias, coleção, cache, receitas e área ficam intactos, e
// itens do catálogo nunca são tocados. Devolve o mesmo objeto se nada muda.
export function repairGeneratedEmojis(save: SaveData): SaveData {
  const ids = Object.keys(save.generated);
  if (ids.length === 0) return save;
  const parentsOf = new Map<string, ItemId[]>();
  for (const [key, result] of Object.entries(save.tried)) {
    if (typeof result !== "string") continue;
    const [sa, sb] = key.split("|");
    const parse = (s: string | undefined): ItemId =>
      s !== undefined && /^\d+$/.test(s) ? Number(s) : (s ?? "");
    parentsOf.set(result, [parse(sa), parse(sb)]);
  }
  const generated: Record<string, GeneratedItem> = { ...save.generated };
  let changed = false;
  // Ordem de descoberta: pai sempre descoberto antes do filho, então o
  // emoji já corrigido do pai serve de herança pro filho.
  const ordered = [
    ...save.discovered.filter((id): id is string => typeof id === "string"),
    ...ids.filter((id) => !save.discovered.includes(id)),
  ];
  for (const id of ordered) {
    const item = generated[id];
    if (!item) continue;
    const parents = (parentsOf.get(id) ?? []).map((pid) =>
      itemInfo({ ...save, generated }, pid),
    );
    const emoji = thematicEmoji(item.name, item.cat, parents);
    if (emoji !== item.emoji) {
      generated[id] = { ...item, emoji };
      changed = true;
    }
  }
  return changed ? { ...save, generated } : save;
}

function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function generateItem(
  save: SaveData,
  a: ItemInfo,
  b: ItemInfo,
  key: string,
): { id: ItemId; item: GeneratedItem } {
  const h = hash(key);
  const takenNames = new Set<string>();
  for (const id of save.discovered) {
    takenNames.add(itemInfo(save, id).name.toLowerCase());
  }
  // Também evita colidir com nome do catálogo ainda não descoberto.
  const catalogNames = catalogNameSet();

  const adj = (cat: string, seed: number) => {
    const list = CAT_ADJECTIVES[cat] ?? CAT_ADJECTIVES.abstratos ?? ["Infinito"];
    return list[seed % list.length] ?? "Infinito";
  };

  const candidates: { name: string; cat: string }[] = [];
  if (a.id === b.id) {
    candidates.push(
      { name: `Grande ${a.name}`, cat: a.cat },
      { name: `${a.name} Gigante`, cat: a.cat },
      { name: `${a.name} Supremo`, cat: a.cat },
      { name: `Mega ${a.name}`, cat: a.cat },
    );
  } else {
    candidates.push(
      { name: `${a.name} ${adj(b.cat, h)}`, cat: b.cat },
      { name: `${b.name} ${adj(a.cat, h >> 3)}`, cat: a.cat },
      { name: `${a.name} de ${b.name}`, cat: a.cat },
      { name: `${b.name} de ${a.name}`, cat: b.cat },
      { name: `${a.name}-${b.name}`, cat: h % 2 ? a.cat : b.cat },
      { name: `${adj(a.cat, h >> 5)} ${b.name}`, cat: b.cat },
      { name: `Rei ${a.name}`, cat: "sobrenatural" },
      { name: `${a.name} Lendário`, cat: a.cat },
      { name: `${b.name} Lendário`, cat: b.cat },
      { name: `Portal de ${a.name}`, cat: "sobrenatural" },
    );
  }
  const start = h % candidates.length;
  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[(start + i) % candidates.length];
    if (!cand) continue;
    const lower = cand.name.toLowerCase();
    if (takenNames.has(lower) || catalogNames.has(lower)) continue;
    const emoji = thematicEmoji(cand.name, cand.cat, [a, b]);
    return {
      id: `g:${slugify(cand.name)}`,
      item: { name: cand.name, emoji, cat: cand.cat },
    };
  }
  // Último recurso, sempre único pelo hash do par.
  const name = `${a.name} Infinito ${h % 997}`;
  return {
    id: `g:${slugify(name)}`,
    item: { name, emoji: thematicEmoji(name, "abstratos", [a, b]), cat: "abstratos" },
  };
}

let _catalogNames: Set<string> | null = null;
function catalogNameSet(): Set<string> {
  if (!_catalogNames) {
    _catalogNames = new Set(ITEMS.map((r) => r[0].toLowerCase()));
  }
  return _catalogNames;
}

// ---------- Combinação ----------

export interface CombineResult {
  save: SaveData;
  resultId: ItemId;
  isNew: boolean;
  fromCatalog: boolean;
}

export function combine(rawSave: SaveData, aId: ItemId, bId: ItemId): CombineResult {
  // Save antigo/importado pode trazer gerado com emoji fora do tema.
  const save = repairGeneratedEmojis(rawSave);
  const key = pairKey(aId, bId);
  let resultId: ItemId | undefined;
  let fromCatalog = false;
  let generated = save.generated;
  let cache = save.cache;

  if (typeof aId === "number" && typeof bId === "number") {
    const hit = recipeMap.get(key);
    if (hit !== undefined) {
      resultId = hit;
      fromCatalog = true;
    }
  }
  if (resultId === undefined) {
    const cached = save.cache[key];
    if (cached !== undefined) {
      resultId = cached;
    } else {
      const gen = generateItem(save, itemInfo(save, aId), itemInfo(save, bId), key);
      resultId = gen.id;
      generated = { ...save.generated, [gen.id]: gen.item };
      cache = { ...save.cache, [key]: gen.id };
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
  return { save: next, resultId, isNew, fromCatalog };
}

// Pais conhecidos (receitas que o jogador já fez) de um item.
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

// Quantas receitas do catálogo usam este item como ingrediente (só contagem,
// sem revelar resultados) — usado como dica no detalhe do item.
const usageCount = new Map<number, number>();
for (let i = 0; i + 2 < RECIPES.length; i += 3) {
  const a = RECIPES[i] ?? -1;
  const b = RECIPES[i + 1] ?? -1;
  usageCount.set(a, (usageCount.get(a) ?? 0) + 1);
  if (b !== a) usageCount.set(b, (usageCount.get(b) ?? 0) + 1);
}
export function catalogUsage(id: ItemId): number {
  return typeof id === "number" ? (usageCount.get(id) ?? 0) : 0;
}

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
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
