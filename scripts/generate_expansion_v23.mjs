// Gerador curado v2.6 do ∞ Infinity Creator ∞ (base 5.000 + expansão lexical + bônus append-only -> 10.050 itens)
// - 17 módulos lexicais em scripts/lexicon_v23/*.mjs com identidade própria em pt-BR
// - Preserva índices 0..10002 (append-only) para compatibilidade com saves v1–v2.5
// - Resolve colisões de pares sem sobrescrever a única rota de nenhum item
// - Calcula custos reais exatos via Dijkstra no grafo efetivo de runtime (inclui CLEANUP_OVERRIDES.cost)
// - Suporta receitas direcionais (A -> B ≠ B -> A) e multi-categorias
// Created by Mlos
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  BONUS_ITEMS_V24,
  CREATIVE_DIR_V24,
  CREATIVE_SYM_V24,
  INGREDIENT_ALIASES,
  SELF_MERGE_V24,
} from "./curated_recipes_v24.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const catalogPath = path.join(rootDir, "src", "catalog.ts");
const lexDir = path.join(__dirname, "lexicon_v23");
const outPath = path.join(rootDir, "src", "expansion_v23.ts");

function normStr(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const rawCatalog = fs.readFileSync(catalogPath, "utf8");
const itemsMatch = rawCatalog.match(/export const ITEMS:.*? = (\[.*?\]);/s);
const recipesMatch = rawCatalog.match(/export const RECIPES.*? = (\[.*?\]);/s);
if (!itemsMatch || !recipesMatch) {
  throw new Error("Não foi possível ler ITEMS/RECIPES de src/catalog.ts");
}

const BASE_ITEMS = JSON.parse(itemsMatch[1]);
const BASE_RECIPES = JSON.parse(recipesMatch[1]);
if (BASE_ITEMS.length !== 5000) {
  throw new Error(`Esperado 5000 itens base, encontrado ${BASE_ITEMS.length}`);
}

// ---------- 1) CLEANUP_OVERRIDES (emojis quebrados, diversidade de 🌊, nomes em inglês/typos) ----------

const CLEANUP_OVERRIDES = {};
function setOverride(id, patch) {
  CLEANUP_OVERRIDES[id] = { ...(CLEANUP_OVERRIDES[id] ?? {}), ...patch };
}

const FIXED_EMOJI = {
  5: "🏞️",     // Lago
  8: "🌊",     // Onda
  10: "💨",    // Poeira (era 🌫️ quebrado)
  12: "♨️",    // Vapor
  16: "⚱️",    // Cinza (evita 🌋 e 🌫️ quebrado)
  19: "🟤",    // Lama (era 💩)
  21: "☁️",    // Neblina (era 🌫️)
  23: "🌐",    // Oceano
  29: "🌀",    // Tsunami
  33: "🏖️",    // Baía
  55: "🌨️",    // Névoa (era 🌫️)
  62: "🛶",    // Rio
  81: "☄️",    // Brasa (diferencia de Lava 🌋 e Vulcão 🌋 — fix auditoria v2.5)
  118: "⛵",    // Mar
  119: "🌔",    // Maré
  126: "🏭",    // Névoa de Poluição (era 🌫️)
  254: "🏭",    // Poluição (era 🌫️)
  429: "📜",    // Moisés (era 🐫)
  527: "🧪",    // Ácido (era 🍄)
  620: "🧩",    // Combinação (era 💉)
  627: "🐕",    // Cão Terra-Nova (era 🦞)
  628: "🦠",    // Célula (era 📱)
  818: "🔥",    // Prometeu (era 👽)
  916: "🪟",    // Vidraça (era 🍞)
  935: "⚫",    // Alcatrão (era 🎶)
  942: "🕯️",   // Altar (era 🛐 quebrado)
  943: "🌳",    // Amazônia (era 📦)
  1037: "💾",   // Chip (era 🍟)
  1085: "📡",   // Detector de Poeira
  1109: "🧹",   // Empoeirado
  1226: "🇯🇴",   // Jordânia (era 🐍)
  1281: "🔩",   // Metal (era 🤘)
  1290: "⛏️",   // Minério (era 🍪)
  1468: "♨️",   // Sopro de Vapor
  2085: "🏞️",  // Lago Sagrado (era 🛐 quebrado)
  2162: "✨",   // Miragem de Vapor
  2219: "☁️",   // Nebuloso
  2237: "💨",   // Nuvem de Poeira
  2255: "🫧",   // Ozônio
  2338: "💨",   // Poeira Amarela
  2348: "🏭",   // Poluição do Ar
  2745: "🌍",   // Atmosfera
  3414: "⚔️",   // Guerras de Névoa
  3457: "👻",   // Homem-Névoa
  3642: "🟤",   // Marrom
  3736: "💨",   // Máquina de Fumaça
  3769: "☁️",   // Nevoeiro Denso
  3942: "💨",   // Poeira Vermelha
  3948: "🏭",   // Poluidor
  4089: "🚜",   // Rolo Compressor Poluente
  4165: "🏙️",  // Cidade da Fumaça
  4278: "🏔️",  // Terra da Névoa
};
for (const [id, emoji] of Object.entries(FIXED_EMOJI)) {
  setOverride(Number(id), { emoji });
}

for (let i = 0; i < BASE_ITEMS.length; i++) {
  const e = CLEANUP_OVERRIDES[i]?.emoji ?? BASE_ITEMS[i][1];
  if (e.includes("\u{1F32B}")) setOverride(i, { emoji: "💨" });
  if (e.includes("\u{1F6D0}")) setOverride(i, { emoji: "🛕" });
}

const WATER_EMOJI_MAP = [
  [/cachoeira|cascata|catarata/i, "💦"],
  [/tsunami|redemoinho|vortice|turbilhao/i, "🌀"],
  [/iceberg|geleira|artico/i, "🧊"],
  [/navio|barco|cruzeiro|balsa|vela|veleiro|iate/i, "🚢"],
  [/pirata|corsario/i, "🏴‍☠️"],
  [/submarino/i, "🤿"],
  [/praia|costa|baia|ilha|litoral/i, "🏝️"],
  [/lago|lagoa|nascente|fonte/i, "🏞️"],
  [/rio|riacho|canal|mississippi|nilo/i, "🛶"],
  [/mar morto|caspio|oceano/i, "🌐"],
  [/atlantida|afundado|submers/i, "🏛️"],
  [/peixe|salmao|truta|atum|carpa/i, "🐟"],
  [/baleia|orca|narval/i, "🐋"],
  [/tubarao/i, "🦈"],
  [/polvo|lula|kraken/i, "🐙"],
  [/alga|coral|anemona/i, "🪸"],
  [/concha|perola|nautilo/i, "🐚"],
  [/surfe|surf/i, "🏄"],
];
for (let i = 0; i < BASE_ITEMS.length; i++) {
  const emoji = CLEANUP_OVERRIDES[i]?.emoji ?? BASE_ITEMS[i][1];
  if (emoji !== "🌊") continue;
  const name = BASE_ITEMS[i][0];
  for (const [rx, rep] of WATER_EMOJI_MAP) {
    if (rx.test(name)) {
      setOverride(i, { emoji: rep });
      break;
    }
  }
}

const NAME_FIXES = {
  107: ["Fonte Vulcânica", "🌋"],
  112: ["Floresta de Algas", "🪸"],
  123: ["Refrigerante Cítrico", "🥤"],
  189: ["Encontro Romântico", "💑"],
  305: ["Destilado Clandestino", "🍶"],
  308: ["Altitude", "🏔️"],
  372: ["Célula Germinativa", "🔬", "natureza"],
  411: ["Polvo Gigante", "🐙"],
  490: ["Maremoto", "🌀"],
  603: ["Carona nas Costas", "🤝"],
  716: ["Lamento", "😢"],
  752: ["Caminhão em Chamas", "🔥"],
  762: ["Refri Vermelho", "🍷"],
  763: ["Refri Oceânico", "🥤"],
  764: ["Refri Artesanal", "🥤"],
  775: ["Gêiser Fiel", "♨️"],
  804: ["Planície Aberta", "🌄", "lugares"],
  834: ["Flocos de Arroz", "🍚"],
  838: ["Sonda Rover", "🤖", "espaco"],
  847: ["Prancha de Duna", "🏜️"],
  848: ["Areiapunk", "🏖️"],
  858: ["Nevepunk", "❄️"],
  920: ["Vela na Prancha", "🏄"],
  973: ["Hambúrguer com Bacon", "🍔"],
  1002: ["Festival do Fogo", "🔥"],
  1035: ["Vaso de Chia", "🌱"],
  1041: ["Sucção", "🌀"],
  1099: ["Sushi do Dragão", "🍣"],
  1114: ["Ensopado Maluco", "🍲"],
  1152: ["Fogo-Fátuo", "🔥"],
  1240: ["Flor de Dente-de-Leão", "🌼", "natureza"],
  1294: ["Triturador", "🔧"],
  1302: ["Rum de Barbados", "🍹", "comida"],
  1307: ["Trator Voador", "🚜", "tecnologia"],
  1440: ["Sorvete Crocante", "🍦", "comida"],
  1459: ["Urso Guardião", "🐻"],
  1541: ["Velejador de Prancha", "🏄"],
  1702: ["Onda Espumante", "🍺", "mar"],
  1843: ["Lavrador", "🌾", "cidade"],
  1973: ["Corte de Frutas", "🍉"],
  2191: ["Besouro-Trator", "🪲"],
  2197: ["Refri Tropical", "🥤"],
  2198: ["Refri Glacial", "🥶"],
  2199: ["Refri Monstro", "👾"],
  2200: ["Refri Tornado", "🌪️"],
  2201: ["Refri Vulcão", "🌋"],
  2202: ["Terremoto Cítrico", "🥤"],
  2375: ["Vaporpunk", "💨", "cultura-pop"],
  2376: ["Chápunk", "🍵", "cultura-pop"],
  2743: ["Astronauta Cítrico", "👨‍🚀"],
  2752: ["Avalanche Cítrica", "🏔️"],
  2773: ["Barco Banana", "🛥️", "mar"],
  2920: ["Fã de Refrigerante", "🥤"],
  2984: ["Chá Chai com Leite", "🍵", "comida"],
  3154: ["Doce de Arroz", "🍪"],
  3301: ["Prancha de Fogo", "🔥"],
  3302: ["Cabra Flamejante", "🐐"],
  3304: ["Peixe com Fritas", "🐟", "comida"],
  3466: ["Chá Quente com Mel", "🍹", "comida"],
  3504: ["Jabba the Hutt", "🐸", "cultura-pop"],
  3557: ["Jipe Off-Road", "🚙", "cidade"],
  3601: ["Ilha do Amor", "🌴", "lugares"],
  3689: ["Ilha dos Macacos", "🐒", "lugares"],
  3705: ["Monte Abissal", "🗻"],
  3724: ["Refri Energético", "⚡"],
  3725: ["Refri do Pântano", "🥤"],
  3726: ["Refri Elétrico", "💡"],
  3727: ["Refrimóvel", "🚗"],
  3734: ["Carro Esportivo Clássico", "🚗", "cidade"],
  3859: ["Peixe Cítrico", "🐟"],
  3997: ["Punk de Lama", "🟤", "cultura-pop"],
  3998: ["Barco Steampunk", "🚢", "cultura-pop"],
  3999: ["Rolo Steampunk", "🚂", "cultura-pop"],
  4067: ["Arroz Tufado", "🍚"],
  4077: ["Robô Cítrico", "🤖"],
  4089: ["Rolo Compressor Poluente", "🚜"],
  4092: ["Rolo Cítrico", "🔧"],
  4165: ["Cidade da Fumaça", "🏙️"],
  4167: ["Fumaça sobre a Água", "💨"],
  4259: ["Sachê de Chá", "🍵", "comida"],
  4369: ["Rei dos Trolls", "👹", "cultura-pop"],
  4382: ["Tsunami Cítrico", "🌀"],
  4756: ["Yoga Quente", "🧘", "cidade"],
  4787: ["Lírio Cítrico", "🌸"],
  4803: ["Super Cogumelo", "🍄", "cultura-pop"],
  4828: ["Refri Polar", "🧊"],
  4918: ["Sanduíche Cítrico", "🥪"],
};

const nameToId = new Map();
const allItems = []; // [name, emoji, cat, cost]

for (let i = 0; i < BASE_ITEMS.length; i++) {
  const row = [...BASE_ITEMS[i]];
  if (NAME_FIXES[i]) {
    const [fixedName, fixedEmoji, fixedCat] = NAME_FIXES[i];
    const cand = normStr(fixedName);
    let unique = true;
    for (let j = 0; j < BASE_ITEMS.length; j++) {
      if (j === i) continue;
      const otherName = NAME_FIXES[j]?.[0] ?? BASE_ITEMS[j][0];
      if (normStr(otherName) === cand) {
        unique = false;
        break;
      }
    }
    const patch = {
      name: unique ? fixedName : `${fixedName} Clássico`,
      emoji: fixedEmoji,
    };
    if (fixedCat) patch.cat = fixedCat;
    setOverride(i, patch);
  }
  const ov = CLEANUP_OVERRIDES[i];
  if (ov?.name) row[0] = ov.name;
  if (ov?.emoji) row[1] = ov.emoji;
  if (ov?.cat) row[2] = ov.cat;
  allItems.push(row);
  const k = normStr(row[0]);
  if (!nameToId.has(k)) nameToId.set(k, i);
}

// ---------- 2) CARREGAR OS 17 MÓDULOS DE LÉXICO CURADO (prioriza Murim, Brasil e alvos principais) ----------

const MODULE_ORDER = [
  "murim.mjs",
  "brasil.mjs",
  "mitologia_fantasia_pop.mjs",
  "fauna_flora.mjs",
  "gastronomia.mjs",
  "lugares_historia.mjs",
  "ciencia_tech.mjs",
  "cultura_artes_esportes.mjs",
  "cotidiano_abstratos.mjs",
  "enciclopedia_natureza_brasil.mjs",
  "enciclopedia_sabores_mundo.mjs",
  "enciclopedia_historia_mundo.mjs",
  "enciclopedia_ciencia_engenharia.mjs",
  "enciclopedia_artes_jogos_esportes.mjs",
  "enciclopedia_fantasia_cotidiano.mjs",
  "enciclopedia_final_1.mjs",
  "enciclopedia_final_2.mjs",
];

function safeEmoji(e) {
  if (!e || typeof e !== "string") return "✨";
  const t = e.trim();
  if (!t || t.includes("\u{1F32B}") || t.includes("\u{1F6D0}")) return "✨";
  return t;
}

const ITEMS_V23 = [];
const EXTRA_CATS = {};
const pendingRecipes = []; // { id, name, cat, ingA, ingB }

function addExtraCat(id, cats) {
  if (!cats || cats.length === 0) return;
  if (!EXTRA_CATS[id]) EXTRA_CATS[id] = [];
  for (const c of cats) {
    if (c && c !== allItems[id]?.[2] && !EXTRA_CATS[id].includes(c)) {
      EXTRA_CATS[id].push(c);
    }
  }
}

for (const fname of MODULE_ORDER) {
  const fpath = path.join(lexDir, fname);
  if (!fs.existsSync(fpath)) {
    throw new Error(`Módulo ausente em scripts/lexicon_v23: ${fname}`);
  }
  const mod = await import(pathToFileURL(fpath).href);
  const rows = Object.values(mod)[0];
  for (const row of rows) {
    if (ITEMS_V23.length >= 5000) break;
    const [rawName, rawEmoji, cat, ingA, ingB, extraCats] = row;
    const name = rawName.trim();
    const norm = normStr(name);
    if (!name || nameToId.has(norm)) continue;

    const id = BASE_ITEMS.length + ITEMS_V23.length;
    const emoji = safeEmoji(rawEmoji);
    ITEMS_V23.push([name, emoji, cat, 99]);
    allItems.push([name, emoji, cat, 99]);
    nameToId.set(norm, id);
    pendingRecipes.push({ id, name, cat, ingA, ingB });
    if (extraCats) addExtraCat(id, extraCats);
  }
}

if (ITEMS_V23.length !== 5000) {
  throw new Error(`Esperado exatamente 5000 novos itens dos 17 módulos, obteve ${ITEMS_V23.length}`);
}

// 2.1) Anexa os itens bônus em APPEND-ONLY (IDs 10000+ — ZERO alteração em 0..9999!)
for (const row of BONUS_ITEMS_V24) {
  const [rawName, rawEmoji, cat, cost, extraCats] = row;
  const name = rawName.trim();
  const norm = normStr(name);
  if (nameToId.has(norm)) {
    throw new Error(`Item bônus duplicado: ${name}`);
  }
  const id = BASE_ITEMS.length + ITEMS_V23.length;
  const emoji = safeEmoji(rawEmoji);
  ITEMS_V23.push([name, emoji, cat, cost ?? 99]);
  allItems.push([name, emoji, cat, cost ?? 99]);
  nameToId.set(norm, id);
  if (extraCats) addExtraCat(id, extraCats);
}
if (ITEMS_V23.length !== 5000 + BONUS_ITEMS_V24.length) {
  throw new Error(`Contagem inesperada em ITEMS_V23: ${ITEMS_V23.length}`);
}

const tryId = (name) => nameToId.get(normStr(name));
const getId = (name) => {
  const id = tryId(name);
  if (id === undefined) throw new Error(`Ingrediente não encontrado no catálogo 10k: "${name}"`);
  return id;
};

// ---------- 3) MULTI-CATEGORIAS EXPLÍCITAS EM 0..4999 ----------

const EXPLICIT_EXTRA_CATS = [
  ["Feijoada", ["comida"]],
  ["Acarajé", ["comida"]],
  ["Baião de Dois", ["comida"]],
  ["Cuscuz Nordestino", ["comida"]],
  ["Moqueca", ["comida"]],
  ["Pão de Queijo", ["comida"]],
  ["Feijão", ["comida"]],
  ["Amazônia", ["natureza", "lugares"]],
  ["Mata Atlântica", ["natureza", "lugares"]],
  ["Pantanal", ["natureza", "lugares"]],
  ["Caatinga", ["natureza", "lugares"]],
  ["Sertão", ["natureza", "lugares"]],
  ["Pão de Açúcar", ["lugares", "natureza"]],
  ["Lençóis Maranhenses", ["lugares", "natureza"]],
  ["Foz do Iguaçu", ["lugares", "natureza"]],
  ["Cristo Redentor", ["lugares", "cidade"]],
  ["Fortaleza", ["lugares", "cidade"]],
  ["Aracaju", ["lugares", "cidade"]],
  ["Teresina", ["lugares", "cidade"]],
  ["Maceió", ["lugares", "cidade"]],
  ["Recife", ["lugares", "cidade", "mar"]],
  ["Boitatá", ["sobrenatural", "animais"]],
  ["Iara", ["sobrenatural", "mar"]],
  ["Saci", ["sobrenatural"]],
  ["Curupira", ["sobrenatural"]],
  ["Cuca", ["sobrenatural", "animais"]],
  ["Dragão", ["animais", "murim"]],
  ["Fênix", ["animais", "murim"]],
  ["Sun Wukong", ["murim", "animais", "cultura-pop"]],
  ["Yin Yang", ["murim"]],
  ["Yin", ["murim"]],
  ["Lago Sagrado", ["murim", "lugares"]],
  ["Tao", ["murim"]],
  ["Buda", ["murim"]],
  ["Kung Fu", ["murim"]],
  ["Monge", ["murim"]],
  ["Templo", ["murim", "lugares"]],
  ["Lótus", ["murim", "natureza"]],
  ["Bambu", ["murim", "natureza"]],
  ["China", ["lugares", "murim"]],
  ["Espada", ["murim"]],
  ["Ninja", ["murim"]],
  ["Tubarão", ["animais"]],
  ["Baleia", ["animais"]],
  ["Polvo", ["animais"]],
  ["Lula", ["animais"]],
  ["Caranguejo", ["animais"]],
  ["Camarão", ["animais", "comida"]],
  ["Lagosta", ["animais", "comida"]],
  ["Salmão", ["animais", "comida"]],
  ["Peixe", ["mar"]],
  ["Praia", ["lugares"]],
  ["Ilha", ["lugares"]],
  ["Floresta", ["lugares"]],
  ["Deserto", ["lugares"]],
  ["Montanha", ["lugares"]],
  ["Vulcão", ["lugares"]],
  ["Caverna", ["lugares"]],
  ["Lago", ["lugares"]],
  ["Rio", ["lugares"]],
  ["Cachoeira", ["lugares"]],
  ["Pântano", ["lugares"]],
  ["Oceano", ["lugares"]],
  ["Mar", ["lugares"]],
  ["Castelo", ["lugares"]],
  ["Pirâmide", ["lugares"]],
  ["Atlântida", ["mar"]],
  ["Mordor", ["lugares"]],
  // Expansão de multi-categorias v2.4
  ["Brigadeiro", ["comida"]],
  ["Coxinha", ["comida"]],
  ["Paçoca", ["comida"]],
  ["Tapioca", ["comida"]],
  ["Beijinho", ["comida"]],
  ["Cocada", ["comida"]],
  ["Quindim", ["comida"]],
  ["Cachaça", ["comida"]],
  ["Caipirinha", ["comida"]],
  ["Açaí", ["comida", "natureza"]],
  ["Bossa Nova", ["cultura-pop"]],
  ["Samba", ["cultura-pop"]],
  ["Frevo", ["cultura-pop"]],
  ["Forró", ["cultura-pop"]],
  ["Sertanejo", ["cultura-pop"]],
  ["Capoeira", ["cultura-pop", "murim"]],
  ["Jiu-Jitsu Brasileiro", ["murim", "cultura-pop"]],
  ["Cerrado", ["natureza", "lugares"]],
  ["Pampa", ["natureza", "lugares"]],
  ["Mula sem Cabeça", ["sobrenatural", "animais"]],
  ["Boto Cor-de-Rosa", ["sobrenatural", "animais", "mar"]],
  ["Cobra-Norato", ["sobrenatural", "animais"]],
  ["Caipora", ["sobrenatural"]],
  ["Mapinguari", ["sobrenatural"]],
  ["Onça-Pintada", ["animais", "natureza"]],
  ["Capivara", ["animais", "natureza"]],
  ["Lobo-Guará", ["animais", "natureza"]],
  ["Mico-Leão-Dourado", ["animais", "natureza"]],
  ["Tamanduá-Bandeira", ["animais", "natureza"]],
  ["Tatu-Bola", ["animais", "natureza"]],
  ["Arara", ["animais", "natureza"]],
  ["Tucano", ["animais", "natureza"]],
  ["Solo Leveling", ["murim", "sobrenatural"]],
  ["Dragon Ball", ["murim"]],
  ["Dragon Ball Z", ["murim"]],
  ["Naruto", ["murim"]],
  ["Kung Fu Panda", ["murim", "animais"]],
  ["Tigre Branco", ["animais"]],
  ["Tartaruga Negra", ["animais", "mar"]],
  ["Fênix de Jade", ["animais"]],
  ["Dragão Azure", ["animais", "mar"]],
  ["Dragão de Jade", ["animais"]],
  ["Baleia", ["animais", "mar"]],
  ["Golfinho", ["animais", "mar"]],
  ["Orca", ["animais", "mar"]],
  ["Pinguim", ["animais", "mar"]],
  ["Foca", ["animais", "mar"]],
  ["Cavalo-Marinho", ["animais", "mar"]],
  ["Estrela-do-Mar", ["animais", "mar"]],
  ["Água-Viva", ["animais", "mar"]],
];
for (const [name, cats] of EXPLICIT_EXTRA_CATS) {
  const id = tryId(name);
  if (id !== undefined) addExtraCat(id, cats);
}

// ---------- 4) RECEITAS: SIMÉTRICAS ESSENCIAIS + DIRECIONAIS (inclui os 3 novos espelhos!) ----------

const symKey = (a, b) => (a <= b ? `${a}|${b}` : `${b}|${a}`);
const dirKey = (a, b) => `${a}>${b}`;

const effectiveSym = new Map();
const effectiveDir = new Map();
const SYMMETRIC_RECIPES_V23 = [];
const DIRECTED_RECIPES_V23 = [];

// 4.1 Base recipes + v2.1 overrides
for (let i = 0; i + 2 < BASE_RECIPES.length; i += 3) {
  const a = BASE_RECIPES[i];
  const b = BASE_RECIPES[i + 1];
  const c = BASE_RECIPES[i + 2];
  effectiveSym.set(symKey(a, b), c);
}
effectiveSym.set(symKey(24, 30), 3619);  // Pedra + Árvore -> Machado
effectiveSym.set(symKey(30, 3619), 117); // Árvore + Machado -> Madeira

// 4.2 Receitas simétricas essenciais v2.3
const ESSENTIAL_SYM = [
  // Vida, Animal e primeiros Animais intuitivos (Animal deixa de ser custo 12!)
  ["Lago", "Raio", "Vida"],
  ["Lago", "Energia", "Vida"],
  ["Pântano", "Raio", "Vida"],
  ["Pântano", "Energia", "Vida"],
  ["Água", "Energia", "Vida"],
  ["Água", "Raio", "Vida"],
  ["Chuva", "Raio", "Vida"],
  ["Poça", "Raio", "Vida"],
  ["Vida", "Campo", "Animal"],
  ["Vida", "Grama", "Animal"],
  ["Vida", "Terra", "Humano"],
  ["Vida", "Água", "Peixe"],
  ["Vida", "Lago", "Peixe"],
  ["Vida", "Rio", "Peixe"],
  ["Vida", "Vento", "Pássaro"],
  ["Vida", "Céu", "Pássaro"],
  ["Vida", "Pântano", "Cobra"],
  ["Vida", "Lama", "Cobra"],
  ["Vida", "Areia", "Cobra"],
  ["Vida", "Deserto", "Cobra"],
  ["Vida", "Pedra", "Tartaruga"],
  ["Vida", "Floresta", "Lobo"],
  ["Vida", "Fogo", "Dragão"],
  ["Vida", "Neve", "Pinguim"],
  ["Vida", "Flor", "Abelha"],
  ["Flor", "Sol", "Abelha"],
  ["Flor", "Mel", "Abelha"],
  ["Humano", "Lobo", "Cachorro"],
  ["Casa", "Lobo", "Cachorro"],
  ["Casa", "Leão", "Gato"],
  ["Humano", "Leão", "Gato"],
  // Pontes clássicas
  ["Pedra", "Árvore", "Machado"],
  ["Árvore", "Machado", "Madeira"],
  ["Rocha", "Rocha", "Montanha"],
  ["Nuvem", "Nuvem", "Tempestade"],
  ["Dragão", "Montanha", "Covil do Dragão"],
  ["Madeira", "Casa", "Guarda-Roupa"],
  ["Guarda-Roupa", "Neve", "Nárnia"],
  ["Leão", "Bruxa", "Nárnia"],
  ["Leão", "Neve", "Nárnia"],
  ["Rei", "Gelo", "Rei da Noite"],
  ["Rei", "Noite", "Rei da Noite"],
  ["Robô", "Dinossauro", "Megazord"],
  ["Robô", "Dragão", "Megazord"],
  ["Robô", "Laser", "Mega Man"],
  ["Dinheiro", "Estrela", "Mega-Sena"],
  ["Yin", "Tao", "Yin Yang"],
  ["Yang", "Tao", "Yin Yang"],
  ["Qi", "Humano", "Cultivador"],
];
for (const [a, b, c] of ESSENTIAL_SYM) {
  const ai = tryId(a);
  const bi = tryId(b);
  const ci = tryId(c);
  if (ai === undefined || bi === undefined || ci === undefined) {
    throw new Error(`Receita essencial inválida: ${a} + ${b} -> ${c}`);
  }
  effectiveSym.set(symKey(ai, bi), ci);
  SYMMETRIC_RECIPES_V23.push(ai, bi, ci);
}

// 4.3 Receitas direcionais v2.3 (A -> B != B -> A)
const DIR_TRIPLES = [
  // Clássicos & Elementos (incluindo NOVO espelho Fogo ↔ Oceano!)
  ["Fogo", "Água", "Água Fervente"],
  ["Água", "Fogo", "Vapor"],
  ["Fogo", "Oceano", "Vulcão Submarino"],
  ["Oceano", "Fogo", "Ilha Vulcânica"],
  ["Fogo", "Árvore", "Incêndio Florestal"],
  ["Árvore", "Fogo", "Fogueira"],
  ["Fogo", "Areia", "Vidro"],
  ["Areia", "Fogo", "Brasa Apagada"],
  ["Pedra", "Árvore", "Machado"],
  ["Árvore", "Pedra", "Raiz na Rocha"],
  ["Vento", "Nuvem", "Céu Limpo"],
  ["Nuvem", "Vento", "Brisa Úmida"],
  ["Vento", "Areia", "Tempestade de Areia"],
  ["Areia", "Vento", "Duna"],
  ["Fogo", "Gelo", "Água"],
  ["Gelo", "Fogo", "Vapor"],
  ["Sol", "Água", "Nuvem"],
  ["Água", "Sol", "Arco-Íris"],
  ["Chuva", "Sol", "Arco-Íris"],
  ["Sol", "Chuva", "Seco"],
  ["Terra", "Água", "Lama"],
  ["Água", "Terra", "Planta"],
  ["Raio", "Árvore", "Fogo"],
  ["Árvore", "Raio", "Cinza"],
  ["Lava", "Água", "Obsidiana"],
  ["Água", "Lava", "Pedra"],
  ["Fogo", "Terra", "Lava"],
  ["Terra", "Fogo", "Brasa"],
  ["Neve", "Sol", "Lago"],
  ["Sol", "Neve", "Vapor"],
  ["Vento", "Oceano", "Onda"],
  ["Oceano", "Vento", "Brisa"],
  ["Montanha", "Vento", "Eco"],
  ["Vento", "Montanha", "Avalanche"],
  ["Vento", "Fogo", "Incêndio Florestal"],
  ["Fogo", "Vento", "Fumaça"],
  ["Terra", "Planta", "Árvore"],
  ["Planta", "Terra", "Semente"],
  ["Água", "Peixe", "Cardume"],
  ["Sol", "Deserto", "Miragem"],
  ["Deserto", "Sol", "Calor"],
  ["Noite", "Sol", "Aurora"],
  ["Sol", "Noite", "Eclipse Solar"],

  // Ramo Murim & Cultivo (incluindo NOVOS espelhos Dragão↔Yin Yang, Sun Wukong↔Dragão e Trovão do Dragão!)
  ["Sun Wukong", "Tempestade", "Nuvem Voadora"],
  ["Tempestade", "Sun Wukong", "Tribulação Celestial"],
  ["Sun Wukong", "Dragão", "Rei Dragão dos Mares"],
  ["Dragão", "Sun Wukong", "Armadura Dourada"],
  ["Sun Wukong", "Metal", "Bastão Ruyi"],
  ["Metal", "Sun Wukong", "Armadura"],
  ["Sun Wukong", "Buda", "Jornada ao Oeste"],
  ["Buda", "Sun Wukong", "Palma de Buda"],
  ["Sun Wukong", "Montanha", "Montanha das Flores"],
  ["Montanha", "Sun Wukong", "Rei Macaco"],
  ["Dragão", "Yin Yang", "Dragão do Equilíbrio"],
  ["Yin Yang", "Dragão", "Harmonia Dracônica"],
  ["Dragão", "Tempestade", "Dragão da Tempestade"],
  ["Tempestade", "Dragão", "Trovão do Dragão"],
  ["Dragão", "Lago Sagrado", "Nascente Espiritual"],
  ["Lago Sagrado", "Dragão", "Dragão de Jade"],
  ["Dragão", "Oceano", "Dragão Azure"],
  ["Oceano", "Dragão", "Leviatã"],
  ["Dragão", "Céu", "Dragão Celestial"],
  ["Céu", "Dragão", "Selo do Firmamento"],
  ["Dragão", "Montanha", "Covil do Dragão"],
  ["Montanha", "Dragão", "Caverna do Dragão"],
  ["Dragão", "Fogo", "Fogo do Dragão"],
  ["Fogo", "Dragão", "Dragão de Fogo"],
  ["Dragão", "Gelo", "Gelo Eterno"],
  ["Gelo", "Dragão", "Dragão de Gelo"],
  ["Dragão", "Espada", "Escama de Dragão"],
  ["Espada", "Dragão", "Caçador Rank S"],
  ["Yin", "Yang", "Yin Yang"],
  ["Yang", "Yin", "Harmonia Celestial"],
  ["Yin Yang", "Cultivo", "Coração do Dao"],
  ["Cultivo", "Yin Yang", "Harmonia Celestial"],
  ["Yin Yang", "Tao", "Dao"],
  ["Tao", "Yin Yang", "Vazio Primordial"],
  ["Espada", "Qi", "Espada Espiritual"],
  ["Qi", "Espada", "Lâmina de Qi"],
  ["Vento", "Espada Espiritual", "Espada Voadora"],
  ["Espada Espiritual", "Vento", "Tempestade de Espadas"],
  ["Pílula de Cultivo", "Humano", "Cultivador"],
  ["Humano", "Pílula de Cultivo", "Alquimista Marcial"],
  ["Tempestade", "Imortal", "Tribulação Celestial"],
  ["Imortal", "Tempestade", "Domínio do Trovão"],
  ["Tempestade", "Alma Nascente", "Tribulação Celestial"],
  ["Alma Nascente", "Tempestade", "Relâmpago Divino"],
  ["Cultivador", "Céu", "Ascensão"],
  ["Céu", "Cultivador", "Soberano Celestial"],
  ["Cultivador", "Montanha", "Sábio da Montanha"],
  ["Montanha", "Cultivador", "Caverna da Meditação"],
  ["Cultivador", "Seita Demoníaca", "Demônio Celestial"],
  ["Seita Demoníaca", "Cultivador", "Caminho do Demônio"],
  ["Cultivador", "Aliança Ortodoxa", "Grande Mestre"],
  ["Aliança Ortodoxa", "Cultivador", "Caminho da Luz"],
  ["Cultivador", "Pílula da Longevidade", "Imortal"],
  ["Pílula da Longevidade", "Cultivador", "Ancestral Antigo"],
  ["Cultivador", "Espelho", "Espelho da Alma"],
  ["Espelho", "Cultivador", "Mar de Consciência"],
  ["Fogo", "Alquimia Marcial", "Fornalha de Pílulas"],
  ["Alquimia Marcial", "Fogo", "Chama Sagrada"],
  ["Qi", "Pedra", "Pedra Espiritual"],
  ["Pedra", "Qi", "Formação Espiritual"],
  ["Qi", "Papel", "Talismã"],
  ["Papel", "Qi", "Pergaminho Secreto"],
  ["Qi", "Água", "Nascente Espiritual"],
  ["Água", "Qi", "Chá Espiritual"],
  ["Qi", "Lótus", "Lótus Celestial"],
  ["Lótus", "Qi", "Postura do Lótus"],
  ["Qi", "Bambu", "Bambu do Vale"],
  ["Bambu", "Qi", "Floresta de Bambu"],
  ["Qi", "Vida", "Despertar Espiritual"],
  ["Vida", "Qi", "Meridiano"],
  ["Qi", "Tornado", "Vórtice de Qi"],
  ["Tornado", "Qi", "Passo Fantasma"],
  ["Dao", "Espada", "Caminho da Espada"],
  ["Espada", "Dao", "Espírito de Espada"],
  ["Dao", "Buraco Negro", "Vazio Primordial"],
  ["Buraco Negro", "Dao", "Karma"],
  ["Dao", "Alma Nascente", "Reencarnação"],
  ["Alma Nascente", "Dao", "Reino da Ascensão"],
  ["Kung Fu", "Dragão", "Palma do Dragão"],
  ["Dragão", "Kung Fu", "Respiração do Dragão"],
  ["Kung Fu", "Buda", "Palma de Buda"],
  ["Buda", "Kung Fu", "Shaolin"],
  ["Kung Fu", "Raio", "Punho do Trovão"],
  ["Raio", "Kung Fu", "Golpe dos Céus"],
  ["Kung Fu", "Ferro", "Punho de Ferro"],
  ["Ferro", "Kung Fu", "Bastão de Ferro"],
  ["Shaolin", "Sino de Bronze", "Sino Dourado"],
  ["Sino de Bronze", "Shaolin", "Monge Guerreiro"],
  ["Demônio Celestial", "Espada", "Espada do Demônio Celestial"],
  ["Espada", "Demônio Celestial", "Aura Assassina"],
  ["Núcleo Dourado", "Ouro", "Corpo Dourado"],
  ["Ouro", "Núcleo Dourado", "Alma Nascente"],
  ["Veneno", "Flor", "Veneno das Mil Flores"],
  ["Flor", "Veneno", "Seita do Veneno"],
  ["Esmeralda", "Fogo", "Chama de Jade"],
  ["Fogo", "Esmeralda", "Jade Celestial"],
  ["Fênix", "Esmeralda", "Fênix de Jade"],
  ["Esmeralda", "Fênix", "Pena da Fênix"],
  ["Tigre", "Gelo", "Tigre Branco"],
  ["Gelo", "Tigre", "Garra do Tigre"],
  ["Tartaruga", "Sombra", "Tartaruga Negra"],
  ["Sombra", "Tartaruga", "Casco da Tartaruga"],

  // Brasil & Cultura direcionais
  ["Amazônia", "Dragão", "Boitatá"],
  ["Dragão", "Amazônia", "Cobra-Norato"],
  ["Amazônia", "Fogo", "Boitatá"],
  ["Fogo", "Amazônia", "Curupira"],
  ["Samba", "Cidade", "Escola de Samba"],
  ["Cidade", "Samba", "Carnaval"],
  ["Café", "Leite", "Café com Leite"],
  ["Leite", "Café", "Pão Francês"],
  ["Churrasco", "Pampa", "Churrasco Gaúcho"],
  ["Pampa", "Churrasco", "Fogo de Chão"],
  ["Praia", "Fortaleza", "Pão de Açúcar"],
  ["Fortaleza", "Praia", "Copacabana"],
  ["Humano", "Espada", "Guerreiro"],
  ["Espada", "Humano", "Espadachim Errante"],
  ["Rei", "Espada", "Excalibur"],
  ["Espada", "Rei", "Camelot"],
  ["Rei", "Gelo", "Rei da Noite"],
  ["Gelo", "Rei", "Castelo de Gelo"],
  ["Madeira", "Casa", "Guarda-Roupa"],
  ["Casa", "Madeira", "Chalé"],
  ["Guarda-Roupa", "Neve", "Nárnia"],
  ["Neve", "Guarda-Roupa", "Iglu"],
  ["Thor", "Metal", "Mjölnir"],
  ["Metal", "Thor", "Asgard"],
  ["Zeus", "Oceano", "Poseidon"],
  ["Oceano", "Zeus", "Tsunami"],
  ["Zeus", "Montanha", "Olimpo"],
  ["Montanha", "Zeus", "Trovoada"],
  ["Sol", "Lua", "Eclipse Solar"],
  ["Lua", "Sol", "Eclipse Lunar"],
  ["Portal", "Espadachim Errante", "Isekai"],
  ["Espadachim Errante", "Portal", "Torre dos Desafios"],
  ["Robô", "Dinossauro", "Megazord"],
  ["Dinossauro", "Robô", "T-Rex"],
];

let dirAdded = 0;
const seenDirKeys = new Set();
const ALL_DIR_TRIPLES = [...DIR_TRIPLES, ...CREATIVE_DIR_V24];
for (const [a, b, c] of ALL_DIR_TRIPLES) {
  const ai = tryId(a);
  const bi = tryId(b);
  const ci = tryId(c);
  if (ai === undefined || bi === undefined || ci === undefined) {
    throw new Error(`Receita direcional inválida (item ausente): ${a}(${ai}) -> ${b}(${bi}) = ${c}(${ci})`);
  }
  if (ai === bi) {
    throw new Error(`Receita direcional degenerada (a === b): ${a} -> ${b} = ${c}`);
  }
  const dk = dirKey(ai, bi);
  if (seenDirKeys.has(dk)) continue; // mantém a primeira (prioridade para DIR_TRIPLES)
  seenDirKeys.add(dk);
  effectiveDir.set(dk, ci);
  DIRECTED_RECIPES_V23.push(ai, bi, ci);
  dirAdded++;
}

// 4.4 Evoluções naturais X + X (v2.4) & Receitas simétricas artesanais (v2.4)
let selfMergeAdded = 0;
for (const [a, c] of SELF_MERGE_V24) {
  const ai = tryId(a);
  const ci = tryId(c);
  if (ai === undefined || ci === undefined) {
    throw new Error(`Self-merge v2.4 inválido: ${a}(${ai}) + ${a} = ${c}(${ci})`);
  }
  if (ai === ci) continue;
  const sk = symKey(ai, ai);
  if (effectiveSym.has(sk)) continue;
  effectiveSym.set(sk, ci);
  SYMMETRIC_RECIPES_V23.push(ai, ai, ci);
  selfMergeAdded++;
}

let creativeSymAdded = 0;
let creativeSymSkippedBusy = 0;
for (const [a, b, c] of CREATIVE_SYM_V24) {
  const ai = tryId(a);
  const bi = tryId(b);
  const ci = tryId(c);
  if (ai === undefined || bi === undefined || ci === undefined) {
    throw new Error(`Receita simétrica v2.4 inválida: ${a}(${ai}) + ${b}(${bi}) = ${c}(${ci})`);
  }
  if (ai === bi || ai === ci || bi === ci) continue;
  const sk = symKey(ai, bi);
  if (effectiveSym.has(sk) || effectiveDir.has(dirKey(ai, bi)) || effectiveDir.has(dirKey(bi, ai))) {
    creativeSymSkippedBusy++;
    continue;
  }
  effectiveSym.set(sk, ci);
  SYMMETRIC_RECIPES_V23.push(ai, bi, ci);
  creativeSymAdded++;
}

// ---------- 5) ALOCADOR TOPOLÓGICO 100% SEMÂNTICO (ZERO fallbacks aleatórios e ZERO ciclos!) ----------

const hasAnyRoute = new Set();
for (const c of effectiveSym.values()) hasAnyRoute.add(c);
for (const c of effectiveDir.values()) hasAnyRoute.add(c);

const SEMANTIC_DOMAIN_POOL = {
  murim: ["Qi", "Cultivo", "Cultivador", "Dao", "Seita", "Murim", "Kung Fu", "Monge", "Templo", "Buda", "Tao", "Yin Yang", "Yin", "Yang", "Dragão", "Espada", "Espada Espiritual", "Montanha", "Nuvem", "Lótus", "Bambu", "China", "Trovão", "Raio", "Tempestade", "Pedra", "Ouro", "Esmeralda", "Vento", "Fogo", "Gelo", "Água", "Lago Sagrado", "Sun Wukong", "Fênix", "Tigre", "Tartaruga", "Veneno", "Pergaminho", "Livro", "Chá", "Sopa", "Vinho", "Alquimia Marcial", "Sombra", "Luz", "Estrela", "Lua", "Sol", "Céu", "Caverna", "Floresta"],
  brasil: ["Amazônia", "Sertão", "Pantanal", "Caatinga", "Mata Atlântica", "Praia", "Rio", "Floresta", "Montanha", "Cidade", "Festa", "Carnaval", "Café", "Feijão", "Feijoada", "Sol", "Ouro", "Ilha", "Barco", "Churrasco", "Cachoeira", "Pão de Queijo", "Acarajé", "Moqueca", "Fortaleza", "Recife", "Aracaju", "Teresina", "Maceió", "Foz do Iguaçu", "Cristo Redentor", "Pão de Açúcar", "Lençóis Maranhenses", "Saci", "Iara", "Curupira", "Boitatá", "Cuca", "Festa Junina", "Jangada", "Mar", "Água", "Terra", "Árvore", "Flor", "Fruta", "Peixe", "Pássaro", "Cobra", "Tigre", "Macaco", "Jacaré", "Formiga", "Queijo", "Bolo", "Doce", "Milho", "Arroz", "Coco", "Limão", "Pimenta", "Chocolate", "Açúcar", "Cerveja", "Vinho", "Tambor", "Violão", "Música", "Dança", "Arte", "Futebol", "Praia", "Duna", "Lago", "Campo", "Fazenda"],
  comida: ["Comida", "Cozinha", "Pão", "Queijo", "Fruta", "Arroz", "Sopa", "Doce", "Especiaria", "Tomate", "Batata", "Milho", "Trigo", "Farinha", "Leite", "Manteiga", "Ovo", "Carne", "Porco", "Galinha", "Peixe", "Camarão", "Salmão", "Chocolate", "Café", "Chá", "Vinho", "Cerveja", "Suco", "Mel", "Açúcar", "Sal", "Alho", "Pimenta", "Limão", "Maçã", "Abacaxi", "Coco", "Cereja", "Uva", "Bolo", "Torta", "Pizza", "Macarrão", "Sanduíche", "Salada", "Sorvete", "Pudim", "Geleia", "Fogo", "Gelo", "Água", "Forno", "Panela", "Mercado", "Restaurante", "Chef", "Feira", "Itália", "França", "Japão", "China", "México", "Espanha", "Portugal", "Alemanha", "Índia"],
  animais: ["Animal", "Vida", "Floresta", "Savana", "Lago", "Oceano", "Montanha", "Pássaro", "Peixe", "Cobra", "Lobo", "Leão", "Urso", "Tigre", "Gato", "Cachorro", "Cavalo", "Coelho", "Rato", "Esquilo", "Macaco", "Porco", "Vaca", "Cabra", "Pato", "Galinha", "Águia", "Coruja", "Sapo", "Tartaruga", "Jacaré", "Crocodilo", "Lagarto", "Dinossauro", "Abelha", "Formiga", "Inseto", "Borboleta", "Aranha", "Caranguejo", "Baleia", "Tubarão", "Polvo", "Golfinho", "Foca", "Pinguim", "Deserto", "Selva", "Neve", "Gelo", "Rio", "Mar", "Ilha", "Praia", "Caverna", "Árvore", "Flor", "Grama", "Campo", "Pântano", "Noite", "Sol", "Lua", "África", "Ásia", "Austrália", "Brasil"],
  lugares: ["Mapa", "Cidade", "Continente", "Ilha", "Montanha", "Praia", "Rio", "Estrada", "Lago", "Vale", "Cânion", "Deserto", "Floresta", "Selva", "Campo", "Pântano", "Caverna", "Vulcão", "Castelo", "Pirâmide", "Templo", "Igreja", "Torre", "Ponte", "Prédio", "Casa", "Mercado", "Praça", "Porto", "Farol", "Europa", "Ásia", "África", "América", "China", "Japão", "Índia", "Egito", "Roma", "Grécia", "Paris", "Londres", "EUA", "Brasil", "Austrália", "Noruega", "Islândia", "Finlândia", "Havaí", "Alpes", "Himalaia", "Everest", "Neve", "Gelo", "Mar", "Oceano", "Sol", "Lua", "Estrela", "Tempo", "História", "Ruína", "Pedra", "Ouro"],
  mar: ["Oceano", "Mar", "Praia", "Recife de Coral", "Navio", "Barco", "Peixe", "Ilha", "Água Salgada", "Onda", "Maré", "Tsunami", "Baía", "Costa", "Farol", "Âncora", "Pirata", "Submarino", "Baleia", "Tubarão", "Polvo", "Lula", "Caranguejo", "Camarão", "Lagosta", "Coral", "Algas", "Pérola", "Concha", "Sal", "Areia", "Vento", "Tempestade", "Gelo", "Iceberg", "Rio", "Lago", "Pântano", "Sereia", "Kraken", "Leviatã", "Atlântida", "Surfe", "Pesca", "Vela de Barco", "Veleiro", "Cruzeiro", "Naufrágio", "Abismo"],
  tecnologia: ["Computador", "Eletricidade", "Ciência", "Robô", "Motor", "Internet", "Metal", "Laser", "Chip", "Bateria", "Rádio", "Câmera", "Telescópio", "Microscópio", "Lupa", "Lente", "Lâmpada", "Energia", "Ferramenta", "Roda", "Ferro", "Aço", "Cobre", "Vidro", "Plástico", "Papel", "Fogo", "Água", "Vento", "Ar", "Sol", "Raio", "Luz", "Som", "Espaço", "Satélite", "Foguete", "Avião", "Carro", "Trem", "Barco", "Submarino", "Casa", "Prédio", "Cidade", "Fábrica", "Mina", "Tempo", "Relógio", "Número", "Matemática", "Lógica", "Ideia", "Código", "Software", "Telefone", "TV"],
  espaco: ["Espaço", "Estrela", "Planeta", "Galáxia", "Lua", "Sol", "Foguete", "Universo", "Cometa", "Meteoro", "Asteroide", "Nebulosa", "Buraco Negro", "Supernova", "Sistema Solar", "Marte", "Júpiter", "Saturno", "Vênus", "Urano", "Plutão", "Eclipse", "Aurora", "Órbita", "Gravidade", "Vácuo", "Astronauta", "Nave Espacial", "Satélite", "Telescópio", "Observatório", "Constelação", "Luz", "Sombra", "Noite", "Tempo", "Frio", "Gelo", "Fogo", "Energia", "Raio", "Pedra", "Poeira", "Ouro", "Cristal", "Portal", "Infinito", "Ciência", "Futuro", "Alien"],
  sobrenatural: ["Magia", "Espírito", "Feitiço", "Fantasma", "Dragão", "Anjo", "Demônio", "Oráculo", "Bruxa", "Mago", "Fada", "Unicórnio", "Fênix", "Golem", "Vampiro", "Lobisomem", "Zumbi", "Múmia", "Esqueleto", "Troll", "Goblin", "Sereia", "Medusa", "Esfinge", "Leviatã", "Kraken", "Zeus", "Thor", "Odin", "Hades", "Poseidon", "Buda", "Templo", "Altar", "Oração", "Milagre", "Bola de Cristal", "Poção", "Varinha", "Livro", "Espelho", "Portal", "Sombra", "Luz", "Noite", "Lua", "Sol", "Estrela", "Fogo", "Gelo", "Raio", "Tempestade", "Floresta", "Montanha", "Caverna", "Castelo", "Túmulo", "Cemitério", "Coroa", "Espada", "Anel", "Ouro", "Cristal", "Tempo"],
  "cultura-pop": ["Cinema", "Música", "Arte", "Livro", "Jogo", "Videogame", "Palco", "Quadrinhos", "Teatro", "Pintura", "Escultura", "Desenho", "Fotografia", "Câmera", "TV", "Rádio", "Festa", "Show", "Dança", "Violão", "Guitarra", "Piano", "Tambor", "Flauta", "Rock", "Jazz", "Pop", "Anime", "Mangá", "Herói", "Vilão", "Mago", "Ninja", "Samurai", "Pirata", "Cavaleiro", "Rei", "Rainha", "Príncipe", "Castelo", "Dragão", "Robô", "Alienígena", "Zumbi", "Vampiro", "Fantasma", "Fada", "Espada", "Escudo", "Coroa", "Estrela", "Sol", "Lua", "Fogo", "Gelo", "Raio", "Espaço", "Futuro", "Tempo", "Amor", "Comédia", "Drama", "Japão", "EUA", "Europa", "Brasil", "Mario", "Star Wars"],
  cidade: ["Cidade", "Casa", "Mercado", "Escola", "Escritório", "Prédio", "Madeira", "Metal", "Pedra", "Tijolo", "Vidro", "Cimento", "Papel", "Tecido", "Borracha", "Plástico", "Couro", "Algodão", "Ouro", "Ferro", "Ponte", "Estrada", "Torre", "Muralha", "Parede", "Janela", "Porta", "Telhado", "Chão", "Sala", "Cozinha", "Quarto", "Banheiro", "Jardim", "Praça", "Parque", "Loja", "Banco", "Hospital", "Fábrica", "Carro", "Trem", "Avião", "Barco", "Bicicleta", "Relógio", "Lâmpada", "Mesa", "Cadeira", "Cama", "Livro", "Caneta", "Lápis", "Tesoura", "Faca", "Chave", "Cadeado", "Caixa", "Garrafa", "Prato", "Panela", "Vaso", "Espelho", "Roupa", "Chapéu", "Sapato", "Dinheiro", "Humano", "Criança", "Rei", "Trabalho", "Festa", "Tempo", "Água", "Fogo"],
  abstratos: ["Ideia", "Tempo", "Amor", "Paz", "Lógica", "Ciência", "História", "Cor", "Forma", "Número", "Matemática", "Vida", "Morte", "Luz", "Sombra", "Noite", "Dia", "Sol", "Lua", "Estrela", "Céu", "Terra", "Água", "Fogo", "Vento", "Energia", "Força", "Gravidade", "Velocidade", "Pressão", "Calor", "Frio", "Seco", "Molhado", "Limpo", "Som", "Eco", "Silêncio", "Voz", "Palavra", "Mensagem", "Livro", "Arte", "Música", "Beleza", "Alegria", "Tristeza", "Raiva", "Medo", "Coragem", "Desejo", "Esperança", "Sonho", "Memória", "Cura", "Saúde", "Sorte", "Destino", "Mistério", "Enigma", "Lei", "Justiça", "Verdade", "Liberdade", "Futuro", "Passado", "Infinito", "Equilíbrio", "Caos", "Ordem", "Harmonia", "Humano", "Coração", "Cérebro", "Olho"],
  natureza: ["Planta", "Árvore", "Flor", "Rocha", "Terra", "Vento", "Chuva", "Sol", "Neve", "Gelo", "Água", "Fogo", "Lava", "Vulcão", "Montanha", "Pedra", "Areia", "Deserto", "Duna", "Praia", "Ilha", "Lago", "Rio", "Cachoeira", "Pântano", "Floresta", "Selva", "Campo", "Grama", "Folha", "Semente", "Raiz", "Madeira", "Tronco", "Cogumelo", "Musgo", "Algas", "Cacto", "Palmeira", "Pinheiro", "Carvalho", "Rosa", "Lírio", "Girassol", "Lótus", "Nuvem", "Neblina", "Tempestade", "Raio", "Trovão", "Tornado", "Furacão", "Arco-Íris", "Aurora", "Pôr do Sol", "Nascer do Sol", "Primavera", "Verão", "Outono", "Inverno", "Noite", "Dia", "Lua", "Estrela", "Cristal", "Diamante", "Esmeralda", "Rubi", "Ouro", "Ferro", "Carvão", "Fóssil", "Âmbar", "Óleo", "Sal", "Vapor", "Fumaça", "Cinza", "Poeira", "Lama", "Argila"],
};

function isPairFree(a, b) {
  if (a === b) return false;
  if (effectiveSym.has(symKey(a, b))) return false;
  if (effectiveDir.has(dirKey(a, b)) || effectiveDir.has(dirKey(b, a))) return false;
  return true;
}

function linkSafeRecipe(a, b, targetId) {
  effectiveSym.set(symKey(a, b), targetId);
  SYMMETRIC_RECIPES_V23.push(a, b, targetId);
  hasAnyRoute.add(targetId);
}

// BFS inicial sobre BASE_RECIPES + ESSENTIAL_SYM + DIRECTED_RECIPES_V23
const reachedNow = new Set([0, 1, 2, 3]);
{
  const initAdj = Array.from({ length: allItems.length }, () => []);
  for (const [k, res] of effectiveDir.entries()) {
    const [sa, sb] = k.split(">");
    const a = Number(sa), b = Number(sb);
    initAdj[a].push([a, b, res]);
    if (b !== a) initAdj[b].push([a, b, res]);
  }
  for (const [k, res] of effectiveSym.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa), b = Number(sb);
    if (effectiveDir.has(dirKey(a, b)) && effectiveDir.has(dirKey(b, a))) continue;
    initAdj[a].push([a, b, res]);
    if (b !== a) initAdj[b].push([a, b, res]);
  }
  const q = [0, 1, 2, 3];
  let h = 0;
  while (h < q.length) {
    const u = q[h++];
    for (const [a, b, res] of initAdj[u]) {
      const other = a === u ? b : a;
      if (!reachedNow.has(other) || reachedNow.has(res)) continue;
      reachedNow.add(res);
      q.push(res);
    }
  }
}

// Helper: propaga reachability de qualquer item recém-vinculado usando arestas existentes (essenciais/direcionais)
const baseAndEssentialByIng = Array.from({ length: allItems.length }, () => []);
for (const [k, res] of effectiveDir.entries()) {
  const [sa, sb] = k.split(">");
  const a = Number(sa), b = Number(sb);
  baseAndEssentialByIng[a].push([a, b, res]);
  if (b !== a) baseAndEssentialByIng[b].push([a, b, res]);
}
for (const [k, res] of effectiveSym.entries()) {
  const [sa, sb] = k.split("|");
  const a = Number(sa), b = Number(sb);
  if (effectiveDir.has(dirKey(a, b)) && effectiveDir.has(dirKey(b, a))) continue;
  baseAndEssentialByIng[a].push([a, b, res]);
  if (b !== a) baseAndEssentialByIng[b].push([a, b, res]);
}
function markReachedAndPropagate(startId) {
  if (reachedNow.has(startId)) return;
  const q = [startId];
  reachedNow.add(startId);
  let h = 0;
  while (h < q.length) {
    const u = q[h++];
    for (const [a, b, res] of baseAndEssentialByIng[u]) {
      const other = a === u ? b : a;
      if (!reachedNow.has(other) || reachedNow.has(res)) continue;
      reachedNow.add(res);
      q.push(res);
    }
  }
}

// Mapa inverso p/ propagar novas receitas adicionadas durante a alocação
const dynamicByIng = Array.from({ length: allItems.length }, () => []);
function addAndPropagate(a, b, targetId) {
  linkSafeRecipe(a, b, targetId);
  dynamicByIng[a].push([a, b, targetId]);
  dynamicByIng[b].push([a, b, targetId]);
  if (reachedNow.has(a) && reachedNow.has(b)) {
    markReachedAndPropagate(targetId);
  }
}

// Resolve ingrediente aplicando aliases curados da v2.4
function resolveIngId(name) {
  const direct = tryId(name);
  if (direct !== undefined) return direct;
  const alias = INGREDIENT_ALIASES[name];
  return alias ? tryId(alias) : undefined;
}

// Passo A: Loop topológico de receitas primárias (prioriza 100% os pares escritos nos 17 módulos!)
const unresolved = [];
const resolvedIds = new Set();
let progress = true;
const pendingSet = new Set(pendingRecipes);
while (progress) {
  progress = false;
  for (const p of [...pendingSet]) {
    if (reachedNow.has(p.id)) {
      resolvedIds.add(p.id);
      pendingSet.delete(p);
      progress = true;
      continue;
    }
    const ai = resolveIngId(p.ingA);
    const bi = resolveIngId(p.ingB);
    const canSelf = ai !== undefined && ai === bi && !effectiveSym.has(symKey(ai, ai)) && ai !== p.id;
    if (
      ai !== undefined &&
      bi !== undefined &&
      reachedNow.has(ai) &&
      reachedNow.has(bi) &&
      (isPairFree(ai, bi) || canSelf)
    ) {
      addAndPropagate(ai, bi, p.id);
      resolvedIds.add(p.id);
      pendingSet.delete(p);
      progress = true;
    }
  }
}

// Passo B: Desbloqueio 100% SEMÂNTICO iterativo + matching lexical + reexecução do loop topológico primário!
let primaryDirect = resolvedIds.size;
let lexicalFallback = 0;
let semanticFallback = 0;
const randomFallbacks = 0;

// Índice lexical leve dos itens alcançados para fallbacks ultra-coerentes (v2.4)
const LEX_STOP = new Set(["de", "do", "da", "dos", "das", "no", "na", "nos", "nas", "em", "com", "para", "por", "e", "a", "o", "as", "os", "um", "uma", "ao", "se"]);
function nameTokens(str) {
  return normStr(str)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !LEX_STOP.has(t));
}
const tokenToIds = new Map();
for (let i = 0; i < allItems.length; i++) {
  for (const tok of nameTokens(allItems[i][0])) {
    let arr = tokenToIds.get(tok);
    if (!arr) { arr = []; tokenToIds.set(tok, arr); }
    if (arr.length < 40) arr.push(i);
  }
}

function getDomainIds(cat) {
  const names = SEMANTIC_DOMAIN_POOL[cat] ?? SEMANTIC_DOMAIN_POOL.natureza;
  const out = [];
  for (const n of names) {
    const id = tryId(n);
    if (id !== undefined && reachedNow.has(id) && !out.includes(id)) out.push(id);
  }
  // Complementa com conceitos globais já alcançados caso o domínio esteja cheio
  for (const g of ["Ideia", "Tempo", "Luz", "Sombra", "Sol", "Lua", "Estrela", "Ouro", "Água", "Fogo", "Vento", "Terra", "Cidade", "Mundo", "Vida", "Magia"]) {
    const id = tryId(g);
    if (id !== undefined && reachedNow.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

function trySemanticPair(p) {
  const ai = resolveIngId(p.ingA);
  const bi = resolveIngId(p.ingB);
  const dom = getDomainIds(p.cat);
  const allCats = [p.cat, ...(EXTRA_CATS[p.id] ?? [])];

  // 1) ingA (se alcançado) + âncora semântica do domínio
  if (ai !== undefined && reachedNow.has(ai)) {
    for (const d of dom) {
      if (isPairFree(ai, d)) return { pair: [ai, d], kind: "lexical" };
    }
  }
  // 2) ingB (se alcançado) + âncora semântica do domínio
  if (bi !== undefined && reachedNow.has(bi)) {
    for (const d of dom) {
      if (isPairFree(bi, d)) return { pair: [bi, d], kind: "lexical" };
    }
  }
  // 2.5) Matching por sobreposição lexical nos tokens do próprio nome p.name (v2.4!)
  const toks = nameTokens(p.name);
  for (const tok of toks) {
    const hits = tokenToIds.get(tok);
    if (!hits) continue;
    for (const hid of hits) {
      if (hid === p.id || !reachedNow.has(hid)) continue;
      for (const d of dom) {
        if (isPairFree(hid, d)) return { pair: [hid, d], kind: "lexical" };
      }
    }
  }
  // 3) Âncora do domínio principal × âncora de categoria extra ou secundária
  for (const c of allCats) {
    const cDom = getDomainIds(c);
    for (let i = 0; i < cDom.length; i++) {
      for (let j = i + 1; j < cDom.length; j++) {
        if (isPairFree(cDom[i], cDom[j])) return { pair: [cDom[i], cDom[j]], kind: "domain" };
      }
    }
  }
  // 4) Qualquer combinação semântica entre âncora do domínio e outra categoria temática
  for (const otherCat of Object.keys(SEMANTIC_DOMAIN_POOL)) {
    if (otherCat === p.cat) continue;
    const oDom = getDomainIds(otherCat);
    for (let i = 0; i < Math.min(dom.length, 20); i++) {
      for (let j = 0; j < Math.min(oDom.length, 25); j++) {
        if (isPairFree(dom[i], oDom[j])) return { pair: [dom[i], oDom[j]], kind: "domain" };
      }
    }
  }
  return null;
}

while (pendingSet.size > 0) {
  // Primeiro tenta desbloquear 1 item via par 100% semântico/lexical
  const nextItem = pendingSet.values().next().value;
  const hit = trySemanticPair(nextItem);
  if (!hit) {
    throw new Error(`Sem par semântico livre para ${nextItem.id}:${nextItem.name} (${nextItem.cat})`);
  }
  addAndPropagate(hit.pair[0], hit.pair[1], nextItem.id);
  if (hit.kind === "lexical") lexicalFallback++;
  else semanticFallback++;
  pendingSet.delete(nextItem);
  unresolved.push(nextItem.id);

  // Imediatamente tenta resolver qualquer dependente usando SUA receita primária!
  let subProg = true;
  while (subProg) {
    subProg = false;
    for (const p of [...pendingSet]) {
      if (reachedNow.has(p.id)) {
        pendingSet.delete(p);
        subProg = true;
        continue;
      }
      const ai = resolveIngId(p.ingA);
      const bi = resolveIngId(p.ingB);
      const canSelf = ai !== undefined && ai === bi && !effectiveSym.has(symKey(ai, ai)) && ai !== p.id;
      if (
        ai !== undefined &&
        bi !== undefined &&
        reachedNow.has(ai) &&
        reachedNow.has(bi) &&
        (isPairFree(ai, bi) || canSelf)
      ) {
        addAndPropagate(ai, bi, p.id);
        primaryDirect++;
        pendingSet.delete(p);
        subProg = true;
      }
    }
  }
}

const fallbackLinked = lexicalFallback + semanticFallback;

// ---------- 6) DIJKSTRA EXATO DE PROFUNDIDADE MÍNIMA NO GRAFO EFETIVO DE RUNTIME ----------

function computeExactCosts() {
  const N = allItems.length;
  const adj = Array.from({ length: N }, () => []);

  // Replica EXATAMENTE a precedência de combine() em src/game.ts:
  // 1) directedRecipeMap(a>b) tem prioridade
  // 2) recipeMap(min|max) vale nos dois sentidos quando não mascarado
  for (const [k, res] of effectiveDir.entries()) {
    const [sa, sb] = k.split(">");
    const a = Number(sa);
    const b = Number(sb);
    adj[a].push([a, b, res]);
    if (b !== a) adj[b].push([a, b, res]);
  }
  for (const [k, res] of effectiveSym.entries()) {
    const [sa, sb] = k.split("|");
    const a = Number(sa);
    const b = Number(sb);
    const m1 = effectiveDir.has(dirKey(a, b));
    const m2 = effectiveDir.has(dirKey(b, a));
    if (m1 && m2) continue;
    adj[a].push([a, b, res]);
    if (b !== a) adj[b].push([a, b, res]);
  }

  const dist = new Int32Array(N).fill(1e9);
  const settled = new Uint8Array(N);
  const buckets = new Map();
  const push = (d, id) => {
    let arr = buckets.get(d);
    if (!arr) { arr = []; buckets.set(d, arr); }
    arr.push(id);
  };

  for (const b of [0, 1, 2, 3]) {
    dist[b] = 1;
    push(1, b);
  }

  let curD = 1;
  let remaining = 4;
  while (remaining > 0) {
    const arr = buckets.get(curD);
    if (!arr || arr.length === 0) {
      curD++;
      if (curD > 200) break;
      continue;
    }
    const u = arr.pop();
    remaining--;
    if (settled[u]) continue;
    settled[u] = 1;
    const du = dist[u];
    const edges = adj[u];
    for (let i = 0; i < edges.length; i++) {
      const [a, b, res] = edges[i];
      // Checa mascaramento exato para aresta simétrica
      const other = a === u ? b : a;
      if (!settled[other]) continue;
      // Verifica se (a, b) ou (b, a) realmente produz res
      const validDir =
        effectiveDir.get(dirKey(a, b)) === res ||
        effectiveDir.get(dirKey(b, a)) === res;
      const validSym =
        effectiveSym.get(symKey(a, b)) === res &&
        (!effectiveDir.has(dirKey(a, b)) || !effectiveDir.has(dirKey(b, a)));
      if (!validDir && !validSym) continue;
      const cand = Math.max(du, dist[other]) + 1;
      if (cand < dist[res]) {
        dist[res] = cand;
        push(cand, res);
        remaining++;
      }
    }
  }
  return dist;
}

let dist = computeExactCosts();
let unreach = [];
for (let i = 0; i < allItems.length; i++) {
  if (dist[i] >= 1e9) unreach.push(i);
}

const disconnectedCycles = unreach.length;
if (unreach.length > 0) {
  throw new Error(
    `Ciclos desconectados inesperados (${unreach.length}): ${unreach.slice(0, 15).map((i) => `${i}:${allItems[i][0]}`).join(", ")}`,
  );
}

// Atualiza custos exatos Dijkstra:
// - em ITEMS_V23 (5000..9999)
// - em CLEANUP_OVERRIDES[i].cost para itens 0..4999 cujo custo mudou!
let baseCostOverrides = 0;
for (let i = 0; i < BASE_ITEMS.length; i++) {
  if (BASE_ITEMS[i][3] !== dist[i]) {
    setOverride(i, { cost: dist[i] });
    baseCostOverrides++;
  }
}
for (let j = 0; j < ITEMS_V23.length; j++) {
  ITEMS_V23[j][3] = dist[BASE_ITEMS.length + j];
}

// Limpa EXTRA_CATS vazios
const cleanExtraCats = {};
for (const [k, v] of Object.entries(EXTRA_CATS)) {
  if (v.length > 0) cleanExtraCats[k] = v;
}

const fileContent = `// Expansão curada v2.6 do ∞ Infinity Creator ∞ — gerada por scripts/generate_expansion_v23.mjs
// ${BASE_ITEMS.length.toLocaleString("pt-BR")} base + ${(ITEMS_V23.length).toLocaleString("pt-BR")} expansão/bônus = ${allItems.length.toLocaleString("pt-BR")} itens em pt-BR (append-only, ZERO matriz cartesiana!),
// custos exatos Dijkstra no grafo efetivo, Ramo Murim & Cultivo, Ramo Brasil,
// receitas direcionais (A -> B ≠ B -> A) e multi-categorias.
// Created by Mlos

export const CLEANUP_OVERRIDES: Record<number, { name?: string; emoji?: string; cat?: string; cost?: number }> = ${JSON.stringify(CLEANUP_OVERRIDES)};

export const ITEMS_V23: [string, string, string, number][] = ${JSON.stringify(ITEMS_V23)};

export const SYMMETRIC_RECIPES_V23: number[] = ${JSON.stringify(SYMMETRIC_RECIPES_V23)};

export const DIRECTED_RECIPES_V23: number[] = ${JSON.stringify(DIRECTED_RECIPES_V23)};

export const EXTRA_CATS_V23: Record<number, string[]> = ${JSON.stringify(cleanExtraCats)};
`;

fs.writeFileSync(outPath, fileContent, "utf8");

// ---------- 7) ESTATÍSTICAS & AUDITORIA ----------
const emojiFreq = {};
const catCounts = {};
let gearCount = 0;
let dailyPoolCount = 0;
for (let i = 0; i < allItems.length; i++) {
  const row = allItems[i];
  const em = row[1];
  emojiFreq[em] = (emojiFreq[em] ?? 0) + 1;
  if (em === "⚙️") gearCount++;
  catCounts[row[2]] = (catCounts[row[2]] ?? 0) + 1;
  if (dist[i] >= 4 && dist[i] <= 8) dailyPoolCount++;
}

const sufFreq = {};
for (const it of ITEMS_V23) {
  const parts = it[0].split(" ");
  if (parts.length >= 2) {
    const last = parts.slice(1).join(" ");
    sufFreq[last] = (sufFreq[last] ?? 0) + 1;
  }
}

// Métricas de conectividade do grafo efetivo (antes vs depois!)
const outDeg = new Int32Array(allItems.length);
const inDeg = new Int32Array(allItems.length);
for (const [k, c] of effectiveSym.entries()) {
  const [sa, sb] = k.split("|");
  const a = Number(sa), b = Number(sb);
  outDeg[a]++; if (a !== b) outDeg[b]++;
  inDeg[c]++;
}
for (const [k, c] of effectiveDir.entries()) {
  const [sa, sb] = k.split(">");
  const a = Number(sa), b = Number(sb);
  outDeg[a]++; if (a !== b) outDeg[b]++;
  inDeg[c]++;
}
let leafBase = 0, leafNew = 0, multiInNew = 0;
for (let i = 0; i < 5000; i++) if (outDeg[i] === 0) leafBase++;
for (let i = 5000; i < allItems.length; i++) {
  if (outDeg[i] === 0) leafNew++;
  if (inDeg[i] >= 2) multiInNew++;
}

console.log("=== EXPANSÃO V2.4 (CURADORIA POTENTE & CRIATIVA) GERADA COM SUCESSO ===");
console.log("Arquivo:", outPath, `(${(Buffer.byteLength(fileContent, "utf8") / 1024).toFixed(1)} KB)`);
console.log("ITEMS_V23:", ITEMS_V23.length, "(total =", allItems.length, ")");
console.log("Receitas diretas:", primaryDirect, "| Fallbacks lexicais:", lexicalFallback, "| Fallbacks domínio:", semanticFallback, "| Fallbacks aleatórios:", randomFallbacks, "| Ciclos desconectados:", disconnectedCycles);
console.log("Curadoria v2.4 -> selfMerge:", selfMergeAdded, "| creativeSym:", creativeSymAdded, `(ocupados: ${creativeSymSkippedBusy})`, "| directedTotal:", dirAdded);
console.log("Conectividade -> totalSym:", effectiveSym.size, "| totalDir:", effectiveDir.size, "| leafBase:", leafBase, "| leafNew:", leafNew, "| multiInNew(inDeg>=2):", multiInNew);
console.log("SYMMETRIC_RECIPES_V23 triplas:", SYMMETRIC_RECIPES_V23.length / 3);
console.log("DIRECTED_RECIPES_V23 triplas:", DIRECTED_RECIPES_V23.length / 3, "(adicionadas:", dirAdded, ")");
console.log("CLEANUP_OVERRIDES:", Object.keys(CLEANUP_OVERRIDES).length, "(cost overrides base:", baseCostOverrides, ")");
console.log("EXTRA_CATS_V23:", Object.keys(cleanExtraCats).length);
console.log("Inalcançáveis (Dijkstra grafo efetivo):", unreach.length);
console.log("Daily pool (cost 4..8):", dailyPoolCount);
console.log("⚙️ count:", gearCount);
console.log("Top 10 sufixos em v23:", Object.entries(sufFreq).sort((a, b) => b[1] - a[1]).slice(0, 10));
console.log("Top 10 emojis (10k):", Object.entries(emojiFreq).sort((a, b) => b[1] - a[1]).slice(0, 10));
console.log("Categorias (primária):", catCounts);
for (const name of ["Vida", "Animal", "Cobra", "Peixe", "Pássaro", "Abelha", "Cachorro", "Gato", "Dragão", "Cultivador", "Qi", "Sun Wukong", "Tribulação Celestial", "Nuvem Voadora", "Dragão do Equilíbrio", "Harmonia Dracônica", "Rei Dragão dos Mares", "Armadura Dourada", "Vulcão Submarino", "Ilha Vulcânica", "Trovão do Dragão", "Buraco Branco", "Minato Namikaze", "Goku"]) {
  const idx = tryId(name);
  console.log(`  Cost ${name} (${idx}):`, idx !== undefined ? dist[idx] : "MISSING");
}
