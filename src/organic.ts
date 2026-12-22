// Motor de fusões orgânicas e trava anti-empilhamento do ∞ Infinity Creator ∞ v2.6.
// Created by Mlos
import { ITEMS } from "./catalog";
import { CLEANUP_OVERRIDES, ITEMS_V23 } from "./expansion_v23";

export interface OrganicInputItem {
  id: number | string;
  name: string;
  emoji: string;
  cat: string;
  generated: boolean;
}

export interface OrganicHitCatalog {
  kind: "catalog";
  catalogId: number;
}

export interface OrganicHitCreated {
  kind: "organic";
  id: string;
  name: string;
  emoji: string;
  cat: string;
}

export type OrganicResult = OrganicHitCatalog | OrganicHitCreated | null;

export function normStr(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function slugify(s: string): string {
  return normStr(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function hashPair(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Índice reverso do catálogo completo (10.050 itens: nome normalizado -> índice)
let _catalogByNorm: Map<string, number> | null = null;
export function getCatalogByNorm(): Map<string, number> {
  if (!_catalogByNorm) {
    _catalogByNorm = new Map();
    for (let i = 0; i < ITEMS.length; i++) {
      const row = ITEMS[i];
      if (!row) continue;
      const name = CLEANUP_OVERRIDES[i]?.name ?? row[0];
      const key = normStr(name);
      if (!_catalogByNorm.has(key)) _catalogByNorm.set(key, i);
    }
    for (let j = 0; j < ITEMS_V23.length; j++) {
      const row = ITEMS_V23[j];
      if (!row) continue;
      const key = normStr(row[0]);
      if (!_catalogByNorm.has(key)) _catalogByNorm.set(key, ITEMS.length + j);
    }
  }
  return _catalogByNorm;
}

// ---------- Trava anti-empilhamento (permite nomes canônicos com Mega/Rei/Portal!) ----------
// Regra do Matheus: palavras como "Rei", "Portal" ou "Mega" são permitidas quando fazem
// parte de um nome/obra/conceito real (ex: Rei da Noite, Portal, Megazord, Mega Man).
// A trava bloqueia apenas empilhamento recursivo/genérico e cadeias Frankenstein.

const STACKING_PATTERNS = [
  /\bportal\s+de\s+portal\b/i,
  /\bportal\s+de\s+(mega|rei|rainha|grande|suprem)/i,
  /\b(mega|rei|rainha|supremo|suprema|lendario|lendaria|gigante)\s+(mega|rei|rainha|portal|supremo|suprema|lendario|lendaria|gigante)\b/i,
  /\binfinito\s+\d+/i,
];

const STOPWORDS = new Set(["de", "do", "da", "dos", "das", "no", "na", "em", "com", "sobre", "a", "o", "as", "os", "e", "por"]);

export function isCleanOrganicName(name: string): boolean {
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 36) return false;
  const n = normStr(trimmed);

  for (const rx of STACKING_PATTERNS) {
    if (rx.test(n)) return false;
  }

  // Máximo de 1 conector "de/do/da" para evitar cadeias como "X de Y de Z"
  const deMatches = n.match(/\b(de|do|da|dos|das)\b/g);
  if (deMatches && deMatches.length > 1) return false;

  const tokens = n.split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 5) return false;

  // Bloqueia palavras repetidas (ex: "Portal de Portal", "Fogo Fogo", "Mega Mega")
  const seen = new Set<string>();
  for (const tok of tokens) {
    if (STOPWORDS.has(tok)) continue;
    if (seen.has(tok)) return false;
    seen.add(tok);
  }
  return true;
}

// ---------- Extração de domínios / traços semânticos ----------

type Trait =
  | "deus"
  | "mitologia"
  | "ceu"
  | "raio"
  | "tempestade"
  | "fogo"
  | "agua"
  | "mar"
  | "gelo"
  | "terra"
  | "pedra"
  | "montanha"
  | "planta"
  | "arvore"
  | "madeira"
  | "vento"
  | "sol"
  | "lua"
  | "espaco"
  | "morte"
  | "sombra"
  | "luz"
  | "metal"
  | "tecnologia"
  | "magia"
  | "animal"
  | "dragao"
  | "monstro"
  | "comida"
  | "musica"
  | "guerra"
  | "realeza"
  | "tempo"
  | "brasil"
  | "cidade"
  | "arte"
  | "amor"
  | "veneno"
  | "ouro"
  | "humano"
  | "festa"
  | "murim"
  | "qi";

// Entidades específicas (match exato no nome normalizado)
const ENTITY_TRAITS: Record<string, Trait[]> = {
  zeus: ["deus", "mitologia", "ceu", "raio", "tempestade"],
  jupiter: ["deus", "mitologia", "ceu", "raio", "espaco"],
  poseidon: ["deus", "mitologia", "mar", "agua", "tempestade"],
  netuno: ["deus", "mitologia", "mar", "agua", "espaco"],
  hades: ["deus", "mitologia", "morte", "fogo", "sombra"],
  odin: ["deus", "mitologia", "magia", "guerra", "ceu"],
  thor: ["deus", "mitologia", "raio", "tempestade", "guerra", "metal"],
  loki: ["deus", "mitologia", "magia", "sombra", "fogo"],
  ares: ["deus", "mitologia", "guerra", "fogo"],
  atena: ["deus", "mitologia", "guerra", "luz", "cidade"],
  apolo: ["deus", "mitologia", "sol", "luz", "musica", "arte"],
  artemis: ["deus", "mitologia", "lua", "animal", "planta"],
  afrodite: ["deus", "mitologia", "amor", "mar"],
  hermes: ["deus", "mitologia", "vento", "ceu"],
  hefesto: ["deus", "mitologia", "fogo", "metal"],
  prometeu: ["mitologia", "fogo", "luz", "humano"],
  cronos: ["deus", "mitologia", "tempo"],
  gaia: ["deus", "mitologia", "terra", "planta"],
  anubis: ["deus", "mitologia", "morte", "sombra", "animal"],
  ra: ["deus", "mitologia", "sol", "luz", "fogo"],
  deus: ["deus", "ceu", "luz"],
  anjo: ["ceu", "luz", "mitologia"],
  demonio: ["fogo", "sombra", "morte", "monstro"],
  diabo: ["fogo", "sombra", "morte"],
  dragao: ["dragao", "fogo", "monstro", "mitologia"],
  fenix: ["fogo", "luz", "animal", "mitologia"],
  kraken: ["mar", "monstro", "agua", "mitologia"],
  sereia: ["mar", "agua", "musica", "mitologia"],
  lobisomem: ["animal", "lua", "sombra", "monstro"],
  vampiro: ["sombra", "morte", "monstro"],
  zumbi: ["morte", "monstro", "veneno"],
  fantasma: ["morte", "sombra", "magia"],
  mago: ["magia", "humano"],
  bruxa: ["magia", "sombra", "veneno"],
  unicornio: ["animal", "magia", "luz"],
  medusa: ["monstro", "pedra", "veneno", "mitologia"],
  olimpo: ["montanha", "ceu", "deus", "mitologia"],
  brasil: ["brasil", "festa", "planta"],
  amazonia: ["brasil", "arvore", "planta", "agua"],
  carnaval: ["brasil", "musica", "festa", "arte"],
  feijoada: ["brasil", "comida"],
  capoeira: ["brasil", "musica", "guerra", "arte"],
  samba: ["brasil", "musica", "festa"],
  pantanal: ["brasil", "agua", "animal", "planta"],
  caatinga: ["brasil", "terra", "sol", "planta"],
  saci: ["brasil", "vento", "magia", "mitologia"],
  curupira: ["brasil", "arvore", "fogo", "mitologia"],
  iara: ["brasil", "agua", "mar", "musica", "mitologia"],
  boitata: ["brasil", "fogo", "animal", "mitologia"],
  "sun wukong": ["murim", "mitologia", "animal", "tempestade", "guerra"],
  "yin yang": ["murim", "qi", "sombra", "luz"],
  yin: ["murim", "qi", "sombra"],
  yang: ["murim", "qi", "luz", "sol"],
  tao: ["murim", "qi", "mitologia"],
  dao: ["murim", "qi", "mitologia"],
  "lago sagrado": ["murim", "agua", "magia", "qi"],
  qi: ["murim", "qi", "magia"],
  murim: ["murim", "guerra"],
  cultivo: ["murim", "qi"],
  cultivador: ["murim", "qi", "humano"],
  seita: ["murim", "cidade"],
  imortal: ["murim", "qi", "tempo"],
  masmorra: ["murim", "monstro", "sombra"],
  cacador: ["murim", "guerra", "humano"],
  isekai: ["murim", "magia", "espaco"],
  regressao: ["murim", "tempo"],
  sertao: ["brasil", "terra", "sol"],
  cerrado: ["brasil", "planta", "terra"],
  pampa: ["brasil", "terra", "animal"],
  mangue: ["brasil", "agua", "planta"],
  "buraco branco": ["espaco", "luz", "tempo"],
  "minato namikaze": ["murim", "raio", "tempo", "humano"],
  goku: ["murim", "qi", "espaco", "guerra", "humano"],
  "dragon ball": ["murim", "dragao", "qi"],
  "dragon ball z": ["murim", "dragao", "qi", "guerra"],
  "super saiyajin": ["murim", "qi", "raio", "guerra"],
  kamehameha: ["murim", "qi", "luz", "guerra"],
  shenlong: ["murim", "dragao", "magia"],
  naruto: ["murim", "vento", "humano", "guerra"],
  frankenstein: ["monstro", "raio", "humano"],
  "ceu limpo": ["ceu", "luz"],
  "ovo de dragao": ["dragao", "fogo"],
  // v2.6 — Infinite Craft Clássicos & Operadores
  "super saiyajin 2": ["murim", "qi", "raio", "guerra"],
  "super saiyajin 3": ["murim", "qi", "raio", "guerra"],
  "super saiyajin 4": ["murim", "qi", "animal", "lua", "guerra"],
  "super saiyajin deus": ["murim", "qi", "deus", "fogo", "guerra"],
  "super saiyajin blue": ["murim", "qi", "deus", "agua", "guerra"],
  "instinto superior": ["murim", "qi", "deus", "espaco", "luz"],
  vegeta: ["murim", "qi", "realeza", "guerra", "humano"],
  piccolo: ["murim", "qi", "guerra", "monstro"],
  freeza: ["espaco", "guerra", "sombra", "monstro"],
  "majin boo": ["magia", "monstro", "comida", "sombra"],
  broly: ["murim", "qi", "monstro", "guerra"],
  gogeta: ["murim", "qi", "luz", "guerra"],
  vegito: ["murim", "qi", "ouro", "guerra"],
  sasuke: ["murim", "raio", "sombra", "guerra", "humano"],
  kakashi: ["murim", "raio", "guerra", "humano"],
  itachi: ["murim", "fogo", "sombra", "lua", "humano"],
  madara: ["murim", "fogo", "espaco", "sombra", "guerra"],
  kurama: ["murim", "animal", "fogo", "monstro"],
  hokage: ["murim", "fogo", "realeza", "humano"],
  luffy: ["mar", "guerra", "humano", "realeza"],
  zoro: ["murim", "guerra", "mar", "humano"],
  "rei dos piratas": ["mar", "realeza", "ouro", "humano"],
  saitama: ["guerra", "humano", "luz"],
  "gojo satoru": ["murim", "espaco", "magia", "luz", "humano"],
  sukuna: ["murim", "sombra", "monstro", "morte", "realeza"],
  tanjiro: ["murim", "agua", "fogo", "guerra", "humano"],
  "sung jin-woo": ["murim", "sombra", "morte", "guerra", "humano"],
  steve: ["cidade", "madeira", "pedra", "humano"],
  herobrine: ["sombra", "morte", "magia", "monstro"],
  "dragao do fim": ["dragao", "sombra", "espaco", "monstro"],
  link: ["guerra", "magia", "humano"],
  "master chief": ["espaco", "guerra", "tecnologia", "metal", "humano"],
  "geralt de rivia": ["guerra", "magia", "animal", "monstro", "humano"],
  sans: ["morte", "sombra", "magia", "musica"],
  voldemort: ["magia", "sombra", "morte", "animal"],
  exodia: ["deus", "magia", "ouro", "monstro"],
  gigachad: ["humano", "pedra", "arte"],
  chatgpt: ["tecnologia", "luz", "arte"],
  "doom slayer": ["guerra", "fogo", "metal", "humano"],
  "cacador de tesouros": ["humano", "ouro", "guerra"],
  sonhador: ["humano", "ceu", "magia"],
  "viajante do tempo": ["humano", "tempo", "espaco", "tecnologia"],
  casal: ["humano", "amor"],
  "alma gemea": ["humano", "amor", "magia"],
  milionario: ["humano", "ouro", "cidade"],
  explorador: ["humano", "terra", "mar"],
  historiador: ["humano", "tempo", "arte"],
};

// Palavras-chave (substring/token no nome normalizado)
const TOKEN_TRAITS: Record<string, Trait[]> = {
  // Elementos e clima
  agua: ["agua"],
  rio: ["agua"],
  lago: ["agua"],
  lagoa: ["agua"],
  chuva: ["agua", "tempestade"],
  cachoeira: ["agua", "pedra"],
  poca: ["agua"],
  vapor: ["agua", "fogo"],
  oceano: ["mar", "agua"],
  mar: ["mar", "agua"],
  onda: ["mar", "agua"],
  mare: ["mar", "agua"],
  tsunami: ["mar", "agua", "tempestade"],
  praia: ["mar", "terra"],
  ilha: ["mar", "terra"],
  coral: ["mar", "planta"],
  abismo: ["mar", "sombra"],
  navio: ["mar", "madeira", "cidade"],
  barco: ["mar", "madeira"],
  pirata: ["mar", "guerra", "ouro"],
  fogo: ["fogo"],
  chama: ["fogo"],
  brasa: ["fogo"],
  lava: ["fogo", "pedra", "terra"],
  magma: ["fogo", "pedra"],
  vulcao: ["fogo", "montanha", "pedra"],
  erupcao: ["fogo", "montanha"],
  incendio: ["fogo"],
  cinza: ["fogo", "terra"],
  fumaca: ["fogo", "vento"],
  gelo: ["gelo", "agua"],
  neve: ["gelo", "agua"],
  nevasca: ["gelo", "tempestade"],
  iceberg: ["gelo", "mar"],
  inverno: ["gelo", "tempo"],
  geada: ["gelo"],
  cristal: ["gelo", "pedra", "luz"],
  raio: ["raio", "tempestade", "ceu"],
  trovao: ["raio", "tempestade", "ceu"],
  relampago: ["raio", "tempestade", "luz"],
  tempestade: ["tempestade", "raio", "vento"],
  furacao: ["tempestade", "vento", "mar"],
  tornado: ["tempestade", "vento"],
  ciclone: ["tempestade", "vento"],
  vento: ["vento", "ceu"],
  ar: ["vento", "ceu"],
  nuvem: ["ceu", "agua"],
  ceu: ["ceu"],
  arco: ["luz", "ceu"],
  terra: ["terra"],
  solo: ["terra"],
  lama: ["terra", "agua"],
  areia: ["terra"],
  deserto: ["terra", "sol"],
  duna: ["terra", "vento"],
  pedra: ["pedra", "terra"],
  rocha: ["pedra", "terra"],
  obsidiana: ["pedra", "fogo", "sombra"],
  montanha: ["montanha", "pedra", "terra"],
  cordilheira: ["montanha", "pedra"],
  caverna: ["pedra", "sombra"],
  terremoto: ["terra", "pedra"],
  // Flora e madeira
  planta: ["planta"],
  flor: ["planta", "amor"],
  folha: ["planta"],
  semente: ["planta"],
  erva: ["planta"],
  cogumelo: ["planta", "veneno"],
  cacto: ["planta", "terra"],
  jardim: ["planta", "arte"],
  arvore: ["arvore", "planta", "madeira"],
  floresta: ["arvore", "planta"],
  selva: ["arvore", "planta", "animal"],
  bosque: ["arvore", "planta"],
  carvalho: ["arvore", "madeira"],
  madeira: ["madeira", "arvore"],
  lenha: ["madeira", "fogo"],
  tronco: ["madeira", "arvore"],
  tabua: ["madeira"],
  // Espaço e astros
  sol: ["sol", "luz", "fogo", "espaco"],
  solar: ["sol", "luz", "espaco"],
  lua: ["lua", "espaco", "sombra"],
  lunar: ["lua", "espaco"],
  eclipse: ["sol", "lua", "sombra", "espaco"],
  estrela: ["espaco", "luz"],
  planeta: ["espaco"],
  galaxia: ["espaco"],
  universo: ["espaco"],
  cosmos: ["espaco"],
  meteoro: ["espaco", "fogo", "pedra"],
  cometa: ["espaco", "gelo", "luz"],
  nebulosa: ["espaco", "luz"],
  astronauta: ["espaco", "humano", "tecnologia"],
  foguete: ["espaco", "tecnologia", "fogo"],
  nave: ["espaco", "tecnologia"],
  alienigena: ["espaco", "monstro"],
  ovni: ["espaco", "tecnologia"],
  // Metais, tesouro, guerra e realeza
  metal: ["metal"],
  ferro: ["metal"],
  aco: ["metal", "guerra"],
  cobre: ["metal", "raio"],
  bronze: ["metal", "guerra"],
  prata: ["metal", "lua"],
  ouro: ["ouro", "metal", "luz"],
  diamante: ["ouro", "pedra", "luz"],
  joia: ["ouro", "arte"],
  tesouro: ["ouro", "realeza"],
  espada: ["guerra", "metal"],
  escudo: ["guerra", "metal"],
  armadura: ["guerra", "metal"],
  canhao: ["guerra", "fogo", "metal"],
  bomba: ["guerra", "fogo", "tecnologia"],
  guerra: ["guerra"],
  batalha: ["guerra"],
  guerreiro: ["guerra", "humano"],
  cavaleiro: ["guerra", "realeza", "metal"],
  samurai: ["guerra", "metal", "humano"],
  ninja: ["guerra", "sombra", "humano"],
  rei: ["realeza", "humano"],
  rainha: ["realeza", "humano"],
  principe: ["realeza", "humano"],
  princesa: ["realeza", "humano"],
  coroa: ["realeza", "ouro"],
  castelo: ["realeza", "pedra", "cidade"],
  trono: ["realeza", "ouro"],
  imperio: ["realeza", "cidade"],
  // Tecnologia e cidade
  tecnologia: ["tecnologia"],
  robo: ["tecnologia", "metal"],
  computador: ["tecnologia"],
  internet: ["tecnologia"],
  eletricidade: ["tecnologia", "raio"],
  energia: ["tecnologia", "raio", "luz"],
  motor: ["tecnologia", "metal"],
  carro: ["tecnologia", "cidade"],
  trem: ["tecnologia", "cidade", "metal"],
  aviao: ["tecnologia", "ceu"],
  laser: ["tecnologia", "luz"],
  satelite: ["tecnologia", "espaco"],
  cyber: ["tecnologia"],
  cidade: ["cidade"],
  casa: ["cidade", "madeira"],
  predio: ["cidade", "pedra"],
  ponte: ["cidade", "pedra"],
  torre: ["cidade", "pedra"],
  farol: ["cidade", "mar", "luz"],
  // Magia, morte, luz, sombra, tempo, amor, veneno
  magia: ["magia"],
  feitico: ["magia"],
  pocao: ["magia", "agua"],
  varinha: ["magia", "madeira"],
  grimorio: ["magia", "arte"],
  runa: ["magia", "pedra"],
  portal: ["magia", "espaco"],
  morte: ["morte", "sombra"],
  caveira: ["morte"],
  esqueleto: ["morte"],
  tumulo: ["morte", "pedra"],
  cemiterio: ["morte", "sombra"],
  sombra: ["sombra"],
  escuridao: ["sombra"],
  noite: ["sombra", "lua"],
  trevas: ["sombra"],
  luz: ["luz"],
  brilho: ["luz"],
  aurora: ["luz", "ceu"],
  tempo: ["tempo"],
  relogio: ["tempo", "tecnologia"],
  ampulheta: ["tempo", "terra"],
  passado: ["tempo"],
  futuro: ["tempo", "tecnologia"],
  amor: ["amor"],
  coracao: ["amor", "humano"],
  beijo: ["amor"],
  veneno: ["veneno"],
  toxico: ["veneno"],
  acido: ["veneno", "agua"],
  // Música, arte, festa, comida, animais, humanos
  musica: ["musica", "arte"],
  cancao: ["musica", "arte"],
  melodia: ["musica", "arte"],
  guitarra: ["musica", "madeira"],
  violao: ["musica", "madeira"],
  piano: ["musica", "arte"],
  tambor: ["musica", "madeira"],
  bateria: ["musica"],
  rock: ["musica", "pedra"],
  danca: ["musica", "festa"],
  arte: ["arte"],
  pintura: ["arte"],
  escultura: ["arte", "pedra"],
  livro: ["arte", "madeira"],
  poesia: ["arte", "amor"],
  teatro: ["arte", "cidade"],
  cinema: ["arte", "tecnologia"],
  festa: ["festa", "musica"],
  comida: ["comida"],
  pao: ["comida"],
  bolo: ["comida", "festa"],
  pizza: ["comida"],
  cafe: ["comida", "brasil"],
  cha: ["comida", "planta"],
  vinho: ["comida", "planta"],
  cerveja: ["comida", "festa"],
  chocolate: ["comida", "amor"],
  queijo: ["comida"],
  arroz: ["comida"],
  feijao: ["comida", "brasil"],
  fruta: ["comida", "planta"],
  mel: ["comida", "animal"],
  acai: ["comida", "brasil", "planta"],
  churrasco: ["comida", "fogo", "brasil"],
  peixe: ["animal", "mar", "agua"],
  tubarao: ["animal", "mar"],
  baleia: ["animal", "mar"],
  polvo: ["animal", "mar"],
  tartaruga: ["animal", "mar"],
  passaro: ["animal", "ceu"],
  aguia: ["animal", "ceu"],
  coruja: ["animal", "sombra", "ceu"],
  lobo: ["animal", "sombra"],
  leao: ["animal", "realeza"],
  tigre: ["animal"],
  urso: ["animal", "arvore"],
  onca: ["animal", "brasil"],
  arara: ["animal", "brasil", "ceu"],
  tucano: ["animal", "brasil", "ceu"],
  capivara: ["animal", "brasil", "agua"],
  gato: ["animal"],
  cachorro: ["animal"],
  cavalo: ["animal"],
  cobra: ["animal", "veneno"],
  serpente: ["animal", "veneno"],
  aranha: ["animal", "veneno", "sombra"],
  abelha: ["animal", "planta"],
  borboleta: ["animal", "planta", "ceu"],
  dinossauro: ["animal", "tempo", "monstro"],
  humano: ["humano"],
  homem: ["humano"],
  mulher: ["humano"],
  heroi: ["humano", "luz", "guerra"],
  vilao: ["humano", "sombra"],
  deus: ["deus", "mitologia"],
  deusa: ["deus", "mitologia"],
  titan: ["deus", "mitologia"],
  // Murim & Cultivo
  qi: ["murim", "qi"],
  dantian: ["murim", "qi"],
  cultivo: ["murim", "qi"],
  cultivador: ["murim", "qi", "humano"],
  seita: ["murim"],
  shaolin: ["murim", "guerra"],
  wudang: ["murim", "montanha"],
  imortal: ["murim", "tempo"],
  pilula: ["murim", "comida"],
  lotus: ["murim", "planta"],
  jade: ["murim", "pedra"],
  talisma: ["murim", "magia"],
  tribulacao: ["murim", "tempestade", "raio"],
  ascensao: ["murim", "ceu"],
  bambu: ["murim", "planta", "madeira"],
  masmorra: ["murim", "sombra", "pedra"],
  cacador: ["murim", "guerra", "humano"],
  isekai: ["murim", "magia"],
  regressao: ["murim", "tempo"],
  tita: ["deus", "mitologia"],
  // Vocabulário extra v2.4 (natureza, Brasil, cozinha, combate, fantasia)
  pantano: ["agua", "terra", "planta"],
  algas: ["mar", "planta"],
  parede: ["cidade", "pedra"],
  tijolo: ["cidade", "pedra"],
  sangue: ["morte", "humano"],
  barro: ["terra", "agua"],
  argila: ["terra", "agua"],
  mangue: ["brasil", "agua", "planta"],
  cerrado: ["brasil", "planta", "terra"],
  caatinga: ["brasil", "terra", "sol"],
  pampa: ["brasil", "terra"],
  sertao: ["brasil", "terra", "sol"],
  fuba: ["comida", "brasil"],
  farinha: ["comida"],
  pipoca: ["comida", "festa"],
  milho: ["comida", "planta", "brasil"],
  cachaca: ["comida", "brasil", "festa"],
  caipirinha: ["comida", "brasil", "festa"],
  berimbau: ["musica", "brasil", "guerra"],
  frevo: ["musica", "brasil", "festa"],
  forro: ["musica", "brasil", "festa"],
  espelho: ["magia", "luz"],
  sonho: ["magia", "lua"],
  lanca: ["guerra", "metal"],
  flecha: ["guerra", "madeira"],
  forja: ["fogo", "metal"],
  muralha: ["cidade", "pedra", "guerra"],
  machado: ["madeira", "metal", "guerra"],
  lente: ["tecnologia", "luz"],
  lampada: ["tecnologia", "luz"],
  ovo: ["animal", "comida"],
};

const CAT_SECONDARY_TRAITS: Record<string, Trait[]> = {
  natureza: ["terra"],
  mar: ["mar", "agua"],
  animais: ["animal"],
  comida: ["comida"],
  lugares: ["terra"],
  cidade: ["cidade"],
  tecnologia: ["tecnologia"],
  espaco: ["espaco"],
  sobrenatural: ["magia"],
  "cultura-pop": ["arte"],
  abstratos: ["tempo"],
  brasil: ["brasil"],
  murim: ["murim", "qi"],
};

export interface ExtractedTraits {
  primary: Set<Trait>;
  all: Set<Trait>;
}

export function extractTraits(item: OrganicInputItem): ExtractedTraits {
  const primary = new Set<Trait>();
  const n = normStr(item.name);

  const exact = ENTITY_TRAITS[n];
  if (exact) {
    for (const t of exact) primary.add(t);
  }

  const tokens = n.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tok of tokens) {
    const hit = TOKEN_TRAITS[tok];
    if (hit) {
      for (const t of hit) primary.add(t);
    }
  }

  // Substring fallback leve para compostos como "tempestade de areia" ou "peixe-voador"
  if (n.includes("brasil") || n.includes("amazon") || n.includes("carioca") || n.includes("baian")) {
    primary.add("brasil");
  }
  if (n.includes("dragao") || n.includes("dragon")) primary.add("dragao");
  if (n.includes("deus") || n.includes("divin") || n.includes("sagrad")) primary.add("deus");

  const all = new Set<Trait>(primary);
  const sec = CAT_SECONDARY_TRAITS[item.cat];
  if (sec) {
    for (const t of sec) all.add(t);
  }

  return { primary, all };
}

// ---------- Regras de cruzamento temático orgânico ----------

interface OrganicCandidate {
  name: string;
  emoji: string;
  cat: string;
}

interface OrganicRule {
  a: Trait;
  b: Trait;
  preferCatalog?: string[];
  organic: OrganicCandidate[];
}

const ORGANIC_RULES: OrganicRule[] = [
  // ---- Divindades & Mitologia ----
  {
    a: "deus",
    b: "mar",
    preferCatalog: ["Poseidon", "Tsunami", "Tempestade", "Kraken", "Sereia"],
    organic: [
      { name: "Tempestade no Mar", emoji: "⛈️", cat: "mar" },
      { name: "Mar Tempestuoso", emoji: "🌊", cat: "mar" },
      { name: "Raio sobre as Águas", emoji: "⚡", cat: "mar" },
      { name: "Fúria dos Mares", emoji: "🔱", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "agua",
    preferCatalog: ["Poseidon", "Água Benta", "Tempestade", "Dilúvio"],
    organic: [
      { name: "Águas Sagradas", emoji: "💧", cat: "sobrenatural" },
      { name: "Raio sobre as Águas", emoji: "⚡", cat: "mar" },
      { name: "Chuva Celestial", emoji: "🌧️", cat: "natureza" },
    ],
  },
  {
    a: "deus",
    b: "fogo",
    preferCatalog: ["Prometeu", "Hades", "Fênix", "Sol"],
    organic: [
      { name: "Fogo Sagrado", emoji: "🔥", cat: "sobrenatural" },
      { name: "Chama Divina", emoji: "✨", cat: "sobrenatural" },
      { name: "Forja Celestial", emoji: "⚒️", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "madeira",
    preferCatalog: ["Carvalho", "Árvore", "Cinza"],
    organic: [
      { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
      { name: "Árvore Atingida por Raio", emoji: "⚡", cat: "natureza" },
      { name: "Bosque Sagrado", emoji: "🌿", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "arvore",
    preferCatalog: ["Carvalho", "Floresta", "Éden"],
    organic: [
      { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
      { name: "Árvore Atingida por Raio", emoji: "⚡", cat: "natureza" },
      { name: "Árvore do Mundo", emoji: "🌲", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "planta",
    preferCatalog: ["Jardim", "Floresta", "Flor"],
    organic: [
      { name: "Bosque Sagrado", emoji: "🌿", cat: "sobrenatural" },
      { name: "Néctar Divino", emoji: "🍯", cat: "sobrenatural" },
      { name: "Flor Celestial", emoji: "🌸", cat: "natureza" },
    ],
  },
  {
    a: "deus",
    b: "montanha",
    preferCatalog: ["Olimpo", "Paraíso", "Céu"],
    organic: [
      { name: "Trono Celeste", emoji: "🏔️", cat: "sobrenatural" },
      { name: "Cume Sagrado", emoji: "⛰️", cat: "lugares" },
      { name: "Santuário nas Nuvens", emoji: "☁️", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "morte",
    preferCatalog: ["Hades", "Anúbis", "Submundo", "Fantasma"],
    organic: [
      { name: "Guardião do Submundo", emoji: "💀", cat: "sobrenatural" },
      { name: "Juízo Final", emoji: "⚖️", cat: "sobrenatural" },
      { name: "Eco das Almas", emoji: "👻", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "sombra",
    preferCatalog: ["Hades", "Eclipse", "Demônio"],
    organic: [
      { name: "Eclipse Sagrado", emoji: "🌑", cat: "sobrenatural" },
      { name: "Oráculo Sombrio", emoji: "🔮", cat: "sobrenatural" },
      { name: "Crepúsculo Divino", emoji: "🌆", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "guerra",
    preferCatalog: ["Thor", "Odin", "Espada", "Herói"],
    organic: [
      { name: "Lâmina Sagrada", emoji: "⚔️", cat: "sobrenatural" },
      { name: "Fúria dos Céus", emoji: "⚡", cat: "sobrenatural" },
      { name: "Égide Divina", emoji: "🛡️", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "metal",
    preferCatalog: ["Thor", "Espada", "Ouro"],
    organic: [
      { name: "Forja Divina", emoji: "⚒️", cat: "sobrenatural" },
      { name: "Martelo Trovejante", emoji: "🔨", cat: "sobrenatural" },
      { name: "Metal Celestial", emoji: "✨", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "humano",
    preferCatalog: ["Herói", "Prometeu", "Anjo", "Profeta"],
    organic: [
      { name: "Semideus", emoji: "⚡", cat: "sobrenatural" },
      { name: "Oráculo Antigo", emoji: "🔮", cat: "sobrenatural" },
      { name: "Escolhido dos Céus", emoji: "✨", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "animal",
    preferCatalog: ["Fênix", "Unicórnio", "Dragão", "Águia"],
    organic: [
      { name: "Fera Sagrada", emoji: "🦁", cat: "sobrenatural" },
      { name: "Águia do Trovão", emoji: "🦅", cat: "sobrenatural" },
      { name: "Guardião Alado", emoji: "🕊️", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "espaco",
    preferCatalog: ["Constelação", "Galáxia", "Sol", "Universo"],
    organic: [
      { name: "Arquiteto Cósmico", emoji: "🌌", cat: "espaco" },
      { name: "Constelação Mítica", emoji: "✨", cat: "espaco" },
      { name: "Trono Estelar", emoji: "🌠", cat: "espaco" },
    ],
  },
  {
    a: "deus",
    b: "comida",
    preferCatalog: ["Mel", "Vinho", "Bolo"],
    organic: [
      { name: "Ambrosia", emoji: "🍯", cat: "sobrenatural" },
      { name: "Néctar Olímpico", emoji: "🍷", cat: "comida" },
      { name: "Banquete Celeste", emoji: "🍽️", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "musica",
    preferCatalog: ["Harpa", "Sereia", "Anjo"],
    organic: [
      { name: "Lira Celestial", emoji: "🎵", cat: "sobrenatural" },
      { name: "Coro dos Céus", emoji: "🎶", cat: "sobrenatural" },
      { name: "Hino Trovejante", emoji: "⚡", cat: "sobrenatural" },
    ],
  },
  {
    a: "deus",
    b: "brasil",
    preferCatalog: ["Amazônia", "Carnaval", "Sol"],
    organic: [
      { name: "Tupã", emoji: "⚡", cat: "brasil" },
      { name: "Trovão Amazônico", emoji: "⛈️", cat: "brasil" },
      { name: "Lenda Tupiniquim", emoji: "🌿", cat: "brasil" },
    ],
  },
  {
    a: "deus",
    b: "tecnologia",
    preferCatalog: ["Eletricidade", "Energia", "Robô"],
    organic: [
      { name: "Deus Ex Machina", emoji: "🤖", cat: "tecnologia" },
      { name: "Núcleo Celestial", emoji: "⚡", cat: "tecnologia" },
      { name: "Oráculo Digital", emoji: "💻", cat: "tecnologia" },
    ],
  },

  // ---- Raio, Tempestade & Clima ----
  {
    a: "raio",
    b: "madeira",
    preferCatalog: ["Cinza", "Brasa", "Fogo"],
    organic: [
      { name: "Árvore Atingida por Raio", emoji: "⚡", cat: "natureza" },
      { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
      { name: "Tronco Carbonizado", emoji: "🪵", cat: "natureza" },
    ],
  },
  {
    a: "raio",
    b: "arvore",
    preferCatalog: ["Cinza", "Fogo", "Carvalho"],
    organic: [
      { name: "Árvore Atingida por Raio", emoji: "⚡", cat: "natureza" },
      { name: "Incêndio na Mata", emoji: "🔥", cat: "natureza" },
      { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
    ],
  },
  {
    a: "raio",
    b: "mar",
    preferCatalog: ["Tempestade", "Tsunami", "Poseidon"],
    organic: [
      { name: "Tempestade no Mar", emoji: "⛈️", cat: "mar" },
      { name: "Mar Tempestuoso", emoji: "🌊", cat: "mar" },
      { name: "Raio sobre as Águas", emoji: "⚡", cat: "mar" },
    ],
  },
  {
    a: "tempestade",
    b: "mar",
    preferCatalog: ["Furacão", "Tsunami", "Ciclone", "Poseidon"],
    organic: [
      { name: "Mar Tempestuoso", emoji: "🌊", cat: "mar" },
      { name: "Tormenta Oceânica", emoji: "⛈️", cat: "mar" },
      { name: "Naufrágio na Tormenta", emoji: "⛵", cat: "mar" },
    ],
  },
  {
    a: "raio",
    b: "metal",
    preferCatalog: ["Eletricidade", "Energia", "Imã"],
    organic: [
      { name: "Para-Raios", emoji: "⚡", cat: "tecnologia" },
      { name: "Bobina Elétrica", emoji: "🔌", cat: "tecnologia" },
      { name: "Aço Magnetizado", emoji: "🧲", cat: "tecnologia" },
    ],
  },
  {
    a: "raio",
    b: "animal",
    preferCatalog: ["Trovão", "Águia"],
    organic: [
      { name: "Ave do Trovão", emoji: "🦅", cat: "sobrenatural" },
      { name: "Fera Elétrica", emoji: "⚡", cat: "animais" },
      { name: "Enguia Relâmpago", emoji: "🐍", cat: "mar" },
    ],
  },
  {
    a: "raio",
    b: "musica",
    preferCatalog: ["Guitarra", "Rock"],
    organic: [
      { name: "Solo Elétrico", emoji: "🎸", cat: "cultura-pop" },
      { name: "Sinfonia do Trovão", emoji: "⚡", cat: "cultura-pop" },
      { name: "Heavy Metal", emoji: "🤘", cat: "cultura-pop" },
    ],
  },
  {
    a: "raio",
    b: "pedra",
    preferCatalog: ["Vidro", "Cristal", "Obsidiana"],
    organic: [
      { name: "Fulgurito", emoji: "💎", cat: "natureza" },
      { name: "Quartzo Carregado", emoji: "⚡", cat: "natureza" },
      { name: "Rocha Fendida", emoji: "🪨", cat: "natureza" },
    ],
  },

  // ---- Elementos Clássicos & Natureza ----
  {
    a: "fogo",
    b: "gelo",
    preferCatalog: ["Vapor", "Água", "Névoa"],
    organic: [
      { name: "Fonte Termal", emoji: "♨️", cat: "natureza" },
      { name: "Choque Térmico", emoji: "💨", cat: "natureza" },
      { name: "Gelo Ardente", emoji: "❄️", cat: "sobrenatural" },
    ],
  },
  {
    a: "fogo",
    b: "mar",
    preferCatalog: ["Vapor", "Ilha", "Obsidiana", "Gêiser"],
    organic: [
      { name: "Vulcão Submarino", emoji: "🌋", cat: "mar" },
      { name: "Águas Ferventes", emoji: "♨️", cat: "mar" },
      { name: "Névoa Marinha", emoji: "🌫️", cat: "mar" },
    ],
  },
  {
    a: "fogo",
    b: "madeira",
    preferCatalog: ["Cinza", "Brasa", "Fumaça"],
    organic: [
      { name: "Fogueira", emoji: "🔥", cat: "natureza" },
      { name: "Carvão Vegetal", emoji: "🪵", cat: "natureza" },
      { name: "Lareira Acesa", emoji: "🏠", cat: "cidade" },
    ],
  },
  {
    a: "fogo",
    b: "metal",
    preferCatalog: ["Espada", "Aço", "Lava"],
    organic: [
      { name: "Forja Incandescente", emoji: "⚒️", cat: "cidade" },
      { name: "Ferro em Brasa", emoji: "🔥", cat: "tecnologia" },
      { name: "Liga Fundida", emoji: "⚙️", cat: "tecnologia" },
    ],
  },
  {
    a: "fogo",
    b: "comida",
    preferCatalog: ["Churrasco", "Pão", "Bolo", "Café"],
    organic: [
      { name: "Prato Flambado", emoji: "🍳", cat: "comida" },
      { name: "Assado na Brasa", emoji: "🍖", cat: "comida" },
      { name: "Tempero Picante", emoji: "🌶️", cat: "comida" },
    ],
  },
  {
    a: "fogo",
    b: "animal",
    preferCatalog: ["Dragão", "Fênix"],
    organic: [
      { name: "Salamandra Ígnea", emoji: "🦎", cat: "sobrenatural" },
      { name: "Lobo das Brasas", emoji: "🐺", cat: "sobrenatural" },
      { name: "Falcão Solar", emoji: "🦅", cat: "sobrenatural" },
    ],
  },
  {
    a: "fogo",
    b: "musica",
    preferCatalog: ["Fogos de Artifício"],
    organic: [
      { name: "Ritmo Ardente", emoji: "🔥", cat: "cultura-pop" },
      { name: "Show Pirotécnico", emoji: "🎆", cat: "cultura-pop" },
      { name: "Batida Quente", emoji: "🥁", cat: "cultura-pop" },
    ],
  },
  {
    a: "gelo",
    b: "animal",
    preferCatalog: ["Pinguim", "Urso Polar", "Baleia"],
    organic: [
      { name: "Lobo Ártico", emoji: "🐺", cat: "animais" },
      { name: "Coruja das Neves", emoji: "🦉", cat: "animais" },
      { name: "Fera Glacial", emoji: "❄️", cat: "sobrenatural" },
    ],
  },
  {
    a: "gelo",
    b: "comida",
    preferCatalog: ["Sorvete", "Açaí"],
    organic: [
      { name: "Raspadinha", emoji: "🍧", cat: "comida" },
      { name: "Gelato Artesanal", emoji: "🍨", cat: "comida" },
      { name: "Bebida Gelada", emoji: "🧊", cat: "comida" },
    ],
  },
  {
    a: "gelo",
    b: "cidade",
    preferCatalog: ["Iglu", "Boneco de Neve", "Nevasca"],
    organic: [
      { name: "Vila Glacial", emoji: "🏔️", cat: "lugares" },
      { name: "Palácio de Gelo", emoji: "❄️", cat: "lugares" },
      { name: "Pista de Patinação", emoji: "⛸️", cat: "cidade" },
    ],
  },
  {
    a: "mar",
    b: "cidade",
    preferCatalog: ["Farol", "Atlântida", "Praia", "Barco"],
    organic: [
      { name: "Cidade Portuária", emoji: "⚓", cat: "cidade" },
      { name: "Metrópole Submersa", emoji: "🌊", cat: "lugares" },
      { name: "Cais Iluminado", emoji: "🏮", cat: "cidade" },
    ],
  },
  {
    a: "mar",
    b: "espaco",
    preferCatalog: ["Planeta", "Lua", "Maré"],
    organic: [
      { name: "Oceano Estelar", emoji: "🌌", cat: "espaco" },
      { name: "Planeta Oceânico", emoji: "🪐", cat: "espaco" },
      { name: "Nebulosa Marinha", emoji: "🌊", cat: "espaco" },
    ],
  },
  {
    a: "mar",
    b: "dragao",
    preferCatalog: ["Serpente Marinha", "Kraken"],
    organic: [
      { name: "Leviatã", emoji: "🐉", cat: "mar" },
      { name: "Dragão Abissal", emoji: "🌊", cat: "sobrenatural" },
      { name: "Serpente das Marés", emoji: "🐍", cat: "mar" },
    ],
  },
  {
    a: "mar",
    b: "musica",
    preferCatalog: ["Sereia", "Onda"],
    organic: [
      { name: "Canto das Marés", emoji: "🎵", cat: "mar" },
      { name: "Sinfonia Oceânica", emoji: "🌊", cat: "cultura-pop" },
      { name: "Balada Pirata", emoji: "🏴‍☠️", cat: "mar" },
    ],
  },
  {
    a: "madeira",
    b: "agua",
    preferCatalog: ["Barco", "Navio", "Ponte"],
    organic: [
      { name: "Jangada", emoji: "🛶", cat: "mar" },
      { name: "Canoa Entalhada", emoji: "🚣", cat: "mar" },
      { name: "Píer de Madeira", emoji: "🪵", cat: "cidade" },
    ],
  },
  {
    a: "madeira",
    b: "musica",
    preferCatalog: ["Violão", "Guitarra", "Piano", "Tambor"],
    organic: [
      { name: "Violino Clássico", emoji: "🎻", cat: "arte" },
      { name: "Flauta de Bambu", emoji: "🎵", cat: "arte" },
      { name: "Berimbau", emoji: "🇧🇷", cat: "brasil" },
    ],
  },
  {
    a: "madeira",
    b: "magia",
    preferCatalog: ["Varinha", "Floresta"],
    organic: [
      { name: "Cajado Arcano", emoji: "🪄", cat: "sobrenatural" },
      { name: "Totem Antigo", emoji: "🗿", cat: "sobrenatural" },
      { name: "Árvore Encantada", emoji: "🌳", cat: "sobrenatural" },
    ],
  },

  // ---- Brasil (Ramo Especial) ----
  {
    a: "brasil",
    b: "comida",
    preferCatalog: ["Feijoada", "Açaí", "Café", "Churrasco"],
    organic: [
      { name: "Pão de Queijo", emoji: "🧀", cat: "brasil" },
      { name: "Brigadeiro", emoji: "🍫", cat: "brasil" },
      { name: "Moqueca Baiana", emoji: "🍲", cat: "brasil" },
      { name: "Tapioca", emoji: "🫓", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "musica",
    preferCatalog: ["Samba", "Carnaval", "Capoeira"],
    organic: [
      { name: "Bossa Nova", emoji: "🎸", cat: "brasil" },
      { name: "Forró Pé de Serra", emoji: "🪗", cat: "brasil" },
      { name: "Maracatu", emoji: "🥁", cat: "brasil" },
      { name: "Roda de Samba", emoji: "🎶", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "animal",
    preferCatalog: ["Onça", "Arara", "Tucano", "Capivara"],
    organic: [
      { name: "Mico-Leão-Dourado", emoji: "🐒", cat: "brasil" },
      { name: "Lobo-Guará", emoji: "🦊", cat: "brasil" },
      { name: "Boto-Cor-de-Rosa", emoji: "🐬", cat: "brasil" },
      { name: "Tatu-Bola", emoji: "🐾", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "magia",
    preferCatalog: ["Saci", "Curupira", "Iara", "Boitatá"],
    organic: [
      { name: "Folclore Brasileiro", emoji: "🔮", cat: "brasil" },
      { name: "Encanto da Mata", emoji: "🌿", cat: "brasil" },
      { name: "Noite de São João", emoji: "🔥", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "mar",
    preferCatalog: ["Praia", "Pão de Açúcar", "Lençóis Maranhenses", "Aracaju"],
    organic: [
      { name: "Fernando de Noronha", emoji: "🏝️", cat: "brasil" },
      { name: "Costa Esmeralda", emoji: "🌊", cat: "brasil" },
      { name: "Jangada Nordestina", emoji: "⛵", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "espaco",
    preferCatalog: ["Foguete", "Estrela", "Constelação"],
    organic: [
      { name: "Cruzeiro do Sul", emoji: "✨", cat: "brasil" },
      { name: "Base de Alcântara", emoji: "🚀", cat: "brasil" },
      { name: "Céu do Sertão", emoji: "🌌", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "tecnologia",
    preferCatalog: ["Avião", "Energia"],
    organic: [
      { name: "14-Bis", emoji: "✈️", cat: "brasil" },
      { name: "Usina de Itaipu", emoji: "⚡", cat: "brasil" },
      { name: "Pix Instantâneo", emoji: "📱", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "fogo",
    preferCatalog: ["Boitatá", "Churrasco", "Caatinga"],
    organic: [
      { name: "Fogueira Junina", emoji: "🔥", cat: "brasil" },
      { name: "Sol do Sertão", emoji: "☀️", cat: "brasil" },
      { name: "Pimenta Malagueta", emoji: "🌶️", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "arvore",
    preferCatalog: ["Amazônia", "Mata Atlântica", "Pantanal"],
    organic: [
      { name: "Ipê Amarelo", emoji: "🌼", cat: "brasil" },
      { name: "Pau-Brasil", emoji: "🌳", cat: "brasil" },
      { name: "Araucária", emoji: "🌲", cat: "brasil" },
    ],
  },
  {
    a: "brasil",
    b: "cidade",
    preferCatalog: ["Pão de Açúcar", "Aracaju", "Teresina"],
    organic: [
      { name: "Pelourinho", emoji: "🏘️", cat: "brasil" },
      { name: "Avenida Paulista", emoji: "🏙️", cat: "brasil" },
      { name: "Praça do Coreto", emoji: "⛲", cat: "brasil" },
    ],
  },

  // ---- Tecnologia, Espaço, Magia, Sombra, Tempo, Arte ----
  {
    a: "tecnologia",
    b: "magia",
    preferCatalog: ["Steampunk", "Energia", "Laser"],
    organic: [
      { name: "Tecnomagia", emoji: "🔮", cat: "tecnologia" },
      { name: "Golem Mecânico", emoji: "🤖", cat: "sobrenatural" },
      { name: "Runa Holográfica", emoji: "✨", cat: "tecnologia" },
    ],
  },
  {
    a: "tecnologia",
    b: "animal",
    preferCatalog: ["Robô", "Dinossauro"],
    organic: [
      { name: "Ciborgue Feral", emoji: "🦾", cat: "tecnologia" },
      { name: "Falcão Drone", emoji: "🦅", cat: "tecnologia" },
      { name: "Tubarão Mecânico", emoji: "🦈", cat: "tecnologia" },
    ],
  },
  {
    a: "tecnologia",
    b: "planta",
    preferCatalog: ["Solar", "Estufa"],
    organic: [
      { name: "Bioenergia", emoji: "🌱", cat: "tecnologia" },
      { name: "Hidroponia", emoji: "💧", cat: "tecnologia" },
      { name: "Jardim Vertical", emoji: "🌿", cat: "cidade" },
    ],
  },
  {
    a: "tecnologia",
    b: "espaco",
    preferCatalog: ["Foguete", "Satélite", "Nave"],
    organic: [
      { name: "Estação Orbital", emoji: "🛰️", cat: "espaco" },
      { name: "Sonda Interestelar", emoji: "🚀", cat: "espaco" },
      { name: "Motor de Dobra", emoji: "🌌", cat: "espaco" },
    ],
  },
  {
    a: "tecnologia",
    b: "musica",
    preferCatalog: ["Sintetizador", "Rádio"],
    organic: [
      { name: "Synthwave", emoji: "🎹", cat: "cultura-pop" },
      { name: "Batida Eletrônica", emoji: "🎧", cat: "cultura-pop" },
      { name: "Orquestra Digital", emoji: "🎵", cat: "tecnologia" },
    ],
  },
  {
    a: "tecnologia",
    b: "agua",
    preferCatalog: ["Barco a Vapor", "Submarino"],
    organic: [
      { name: "Usina Hidrelétrica", emoji: "⚡", cat: "tecnologia" },
      { name: "Sonda Abissal", emoji: "🌊", cat: "tecnologia" },
      { name: "Turbina Marinha", emoji: "⚙️", cat: "tecnologia" },
    ],
  },
  {
    a: "espaco",
    b: "animal",
    preferCatalog: ["Baleia", "Dragão", "Gato"],
    organic: [
      { name: "Baleia Cósmica", emoji: "🐋", cat: "espaco" },
      { name: "Fênix Estelar", emoji: "🔥", cat: "espaco" },
      { name: "Lobo das Constelações", emoji: "🐺", cat: "espaco" },
    ],
  },
  {
    a: "espaco",
    b: "cidade",
    preferCatalog: ["Estação Espacial", "Planeta"],
    organic: [
      { name: "Colônia Lunar", emoji: "🌙", cat: "espaco" },
      { name: "Cidadela Orbital", emoji: "🏙️", cat: "espaco" },
      { name: "Porto Estelar", emoji: "🚀", cat: "espaco" },
    ],
  },
  {
    a: "espaco",
    b: "magia",
    preferCatalog: ["Eclipse", "Buraco Negro", "Aurora"],
    organic: [
      { name: "Astrolábio Arcano", emoji: "🔭", cat: "sobrenatural" },
      { name: "Grimório Estelar", emoji: "📖", cat: "sobrenatural" },
      { name: "Cometa Encantado", emoji: "☄️", cat: "espaco" },
    ],
  },
  {
    a: "espaco",
    b: "musica",
    preferCatalog: ["Silêncio", "Eco"],
    organic: [
      { name: "Sinfonia das Esferas", emoji: "🌌", cat: "espaco" },
      { name: "Eco Galáctico", emoji: "🎵", cat: "espaco" },
      { name: "Pulsar Harmônico", emoji: "✨", cat: "espaco" },
    ],
  },
  {
    a: "sombra",
    b: "luz",
    preferCatalog: ["Eclipse", "Crepúsculo", "Aurora"],
    organic: [
      { name: "Penumbra", emoji: "🌗", cat: "abstratos" },
      { name: "Clarão Noturno", emoji: "✨", cat: "natureza" },
      { name: "Equilíbrio Cósmico", emoji: "☯️", cat: "abstratos" },
    ],
  },
  {
    a: "sombra",
    b: "fogo",
    preferCatalog: ["Obsidiana", "Demônio", "Cinza"],
    organic: [
      { name: "Chama Negra", emoji: "🖤", cat: "sobrenatural" },
      { name: "Brasa Sombria", emoji: "🔥", cat: "sobrenatural" },
      { name: "Fogo Fátuo", emoji: "👻", cat: "sobrenatural" },
    ],
  },
  {
    a: "sombra",
    b: "animal",
    preferCatalog: ["Lobisomem", "Coruja", "Morcego", "Gato"],
    organic: [
      { name: "Pantera Noturna", emoji: "🐆", cat: "animais" },
      { name: "Corvo das Sombras", emoji: "🐦‍⬛", cat: "sobrenatural" },
      { name: "Lobo da Meia-Noite", emoji: "🐺", cat: "sobrenatural" },
    ],
  },
  {
    a: "sombra",
    b: "musica",
    preferCatalog: ["Fantasma", "Ópera"],
    organic: [
      { name: "Noturno ao Piano", emoji: "🎹", cat: "arte" },
      { name: "Réquiem Sombrio", emoji: "🎻", cat: "sobrenatural" },
      { name: "Melodia da Meia-Noite", emoji: "🌙", cat: "cultura-pop" },
    ],
  },
  {
    a: "ouro",
    b: "dragao",
    preferCatalog: ["Tesouro", "Castelo"],
    organic: [
      { name: "Covil Dourado", emoji: "🐉", cat: "sobrenatural" },
      { name: "Tesouro Guardado", emoji: "💰", cat: "sobrenatural" },
      { name: "Escama de Ouro", emoji: "✨", cat: "sobrenatural" },
    ],
  },
  {
    a: "ouro",
    b: "cidade",
    preferCatalog: ["El Dorado", "Castelo", "Pirâmide"],
    organic: [
      { name: "Cidade Dourada", emoji: "🏛️", cat: "lugares" },
      { name: "Câmara do Tesouro", emoji: "👑", cat: "lugares" },
      { name: "Palácio Reluzente", emoji: "✨", cat: "cidade" },
    ],
  },
  {
    a: "tempo",
    b: "pedra",
    preferCatalog: ["Fóssil", "Areia", "Pirâmide"],
    organic: [
      { name: "Ruína Milenar", emoji: "🏛️", cat: "lugares" },
      { name: "Relógio de Sol", emoji: "☀️", cat: "cidade" },
      { name: "Monólito Antigo", emoji: "🗿", cat: "lugares" },
    ],
  },
  {
    a: "tempo",
    b: "arvore",
    preferCatalog: ["Fóssil", "Carvalho", "Floresta"],
    organic: [
      { name: "Sequoia Milenar", emoji: "🌲", cat: "natureza" },
      { name: "Bonsai Ancestral", emoji: "🪴", cat: "natureza" },
      { name: "Anéis do Tempo", emoji: "🪵", cat: "natureza" },
    ],
  },
  {
    a: "tempo",
    b: "cidade",
    preferCatalog: ["Ruínas", "Pirâmide", "Atlântida"],
    organic: [
      { name: "Cidade Perdida", emoji: "🏛️", cat: "lugares" },
      { name: "Metrópole do Amanhã", emoji: "🌆", cat: "tecnologia" },
      { name: "Torre do Relógio", emoji: "🕰️", cat: "cidade" },
    ],
  },
  {
    a: "veneno",
    b: "planta",
    preferCatalog: ["Planta Carnívora", "Cogumelo", "Erva Daninha"],
    organic: [
      { name: "Beladona", emoji: "🌿", cat: "natureza" },
      { name: "Espinho Peçonhento", emoji: "🌵", cat: "natureza" },
      { name: "Flor Venenosa", emoji: "🌺", cat: "natureza" },
    ],
  },
  {
    a: "veneno",
    b: "animal",
    preferCatalog: ["Cobra", "Aranha", "Escorpião"],
    organic: [
      { name: "Víbora Esmeralda", emoji: "🐍", cat: "animais" },
      { name: "Sapo Dardo", emoji: "🐸", cat: "animais" },
      { name: "Água-Viva Letal", emoji: "🪼", cat: "mar" },
    ],
  },
  {
    a: "comida",
    b: "magia",
    preferCatalog: ["Poção", "Mel", "Chá"],
    organic: [
      { name: "Elixir Encantado", emoji: "🧪", cat: "sobrenatural" },
      { name: "Banquete Mágico", emoji: "✨", cat: "comida" },
      { name: "Fruto Dourado", emoji: "🍎", cat: "sobrenatural" },
    ],
  },
  {
    a: "comida",
    b: "espaco",
    preferCatalog: ["Queijo", "Lua"],
    organic: [
      { name: "Ração Orbital", emoji: "🚀", cat: "comida" },
      { name: "Pó de Estrela Doce", emoji: "✨", cat: "comida" },
      { name: "Café Galáctico", emoji: "☕", cat: "espaco" },
    ],
  },
  {
    a: "arte",
    b: "fogo",
    preferCatalog: ["Vidro", "Cerâmica", "Fogos de Artifício"],
    organic: [
      { name: "Vidro Soprado", emoji: "🏺", cat: "arte" },
      { name: "Escultura em Bronze", emoji: "🗿", cat: "arte" },
      { name: "Dança das Chamas", emoji: "🔥", cat: "arte" },
    ],
  },
  {
    a: "arte",
    b: "tecnologia",
    preferCatalog: ["Cinema", "Fotografia"],
    organic: [
      { name: "Arte Digital", emoji: "🎨", cat: "tecnologia" },
      { name: "Escultura Holográfica", emoji: "✨", cat: "tecnologia" },
      { name: "Pixel Art", emoji: "👾", cat: "cultura-pop" },
    ],
  },
  {
    a: "amor",
    b: "magia",
    preferCatalog: ["Poção", "Flor"],
    organic: [
      { name: "Elixir do Amor", emoji: "💘", cat: "sobrenatural" },
      { name: "Laço Eterno", emoji: "💞", cat: "abstratos" },
      { name: "Rosa Encantada", emoji: "🌹", cat: "sobrenatural" },
    ],
  },
  {
    a: "guerra",
    b: "magia",
    preferCatalog: ["Dragão", "Cavaleiro", "Espada"],
    organic: [
      { name: "Lâmina Rúnica", emoji: "⚔️", cat: "sobrenatural" },
      { name: "Paladino Arcano", emoji: "🛡️", cat: "sobrenatural" },
      { name: "Escudo de Energia", emoji: "✨", cat: "sobrenatural" },
    ],
  },
  {
    a: "guerra",
    b: "espaco",
    preferCatalog: ["Laser", "Nave"],
    organic: [
      { name: "Batalha Estelar", emoji: "🚀", cat: "espaco" },
      { name: "Sabre de Plasma", emoji: "⚡", cat: "tecnologia" },
      { name: "Frota Galáctica", emoji: "🛸", cat: "espaco" },
    ],
  },
  {
    a: "realeza",
    b: "animal",
    preferCatalog: ["Leão", "Águia", "Dragão"],
    organic: [
      { name: "Brasão Real", emoji: "🦁", cat: "cidade" },
      { name: "Grifo Dourado", emoji: "🦅", cat: "sobrenatural" },
      { name: "Corcel da Coroa", emoji: "🐎", cat: "animais" },
    ],
  },
  {
    a: "realeza",
    b: "mar",
    preferCatalog: ["Poseidon", "Atlântida", "Sereia"],
    organic: [
      { name: "Coroa de Coral", emoji: "👑", cat: "mar" },
      { name: "Trono Submerso", emoji: "🔱", cat: "mar" },
      { name: "Armada Real", emoji: "⛵", cat: "mar" },
    ],
  },
  {
    a: "humano",
    b: "espaco",
    preferCatalog: ["Astronauta", "Foguete"],
    organic: [
      { name: "Viajante Estelar", emoji: "👩‍🚀", cat: "espaco" },
      { name: "Explorador Cósmico", emoji: "🔭", cat: "espaco" },
    ],
  },
  {
    a: "humano",
    b: "mar",
    preferCatalog: ["Marinheiro", "Pescador", "Pirata", "Jangadeiro", "Sereia", "Surfe"],
    organic: [
      { name: "Navegador", emoji: "🧭", cat: "mar" },
      { name: "Mergulhador Abissal", emoji: "🤿", cat: "mar" },
    ],
  },
  // ---- Operador Humano v2.5 (profissões, arquétipos & jornadas) ----
  {
    a: "humano",
    b: "fogo",
    preferCatalog: ["Bombeiro", "Ferreiro", "Cozinheiro"],
    organic: [
      { name: "Guardião das Chamas", emoji: "🔥", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "agua",
    preferCatalog: ["Pescador", "Marinheiro", "Surfe"],
    organic: [
      { name: "Nadador", emoji: "🏊", cat: "mar" },
    ],
  },
  {
    a: "humano",
    b: "vento",
    preferCatalog: ["Piloto", "Super-Herói", "Anjo"],
    organic: [
      { name: "Aviador", emoji: "✈️", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "arvore",
    preferCatalog: ["Lenhador", "Carpinteiro", "Bandeirante"],
    organic: [
      { name: "Guarda Florestal", emoji: "🌲", cat: "natureza" },
    ],
  },
  {
    a: "humano",
    b: "madeira",
    preferCatalog: ["Carpinteiro", "Lenhador"],
    organic: [
      { name: "Artesão", emoji: "🪵", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "metal",
    preferCatalog: ["Ferreiro", "Cavaleiro", "Robô"],
    organic: [
      { name: "Armeiro", emoji: "⚒️", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "comida",
    preferCatalog: ["Chef", "Cozinheiro"],
    organic: [
      { name: "Confeiteiro", emoji: "👨‍🍳", cat: "comida" },
    ],
  },
  {
    a: "humano",
    b: "animal",
    preferCatalog: ["Domador", "Caçador", "Biólogo"],
    organic: [
      { name: "Veterinário", emoji: "🐾", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "dragao",
    preferCatalog: ["Domador", "Caçador", "Guerreiro"],
    organic: [
      { name: "Cavaleiro de Dragão", emoji: "🐉", cat: "sobrenatural" },
    ],
  },
  {
    a: "humano",
    b: "tecnologia",
    preferCatalog: ["Cientista", "Astrônomo", "Ciborgue"],
    organic: [
      { name: "Inventor", emoji: "🔬", cat: "tecnologia" },
    ],
  },
  {
    a: "humano",
    b: "brasil",
    preferCatalog: ["Gaúcho", "Sertanejo", "Bandeirante", "Jangadeiro"],
    organic: [
      { name: "Sambista", emoji: "🥁", cat: "brasil" },
    ],
  },
  {
    a: "humano",
    b: "murim",
    preferCatalog: ["Cultivador", "Samurai", "Monge", "Sábio"],
    organic: [
      { name: "Artista Marcial", emoji: "🥋", cat: "murim" },
    ],
  },
  {
    a: "humano",
    b: "magia",
    preferCatalog: ["Mago", "Sábio", "Herói"],
    organic: [
      { name: "Feiticeiro", emoji: "🧙", cat: "sobrenatural" },
    ],
  },
  {
    a: "humano",
    b: "guerra",
    preferCatalog: ["Guerreiro", "Samurai", "Soldado", "Cavaleiro"],
    organic: [
      { name: "Estrategista", emoji: "⚔️", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "pedra",
    preferCatalog: ["Pedreiro", "Arquiteto", "Ferreiro"],
    organic: [
      { name: "Escultor", emoji: "🗿", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "raio",
    preferCatalog: ["Flash", "Super-Herói", "Cientista"],
    organic: [
      { name: "Velocista", emoji: "⚡", cat: "cultura-pop" },
    ],
  },
  {
    a: "humano",
    b: "musica",
    preferCatalog: ["Músico", "Artista"],
    organic: [
      { name: "Compositor", emoji: "🎵", cat: "cultura-pop" },
    ],
  },
  // ---- Operadores Humanos v2.6 (Tesouro, Céu Limpo, Tempo, Amor) ----
  {
    a: "humano",
    b: "ouro",
    preferCatalog: ["Caçador de Tesouros", "Milionário", "Rico"],
    organic: [
      { name: "Garimpeiro", emoji: "⛏️", cat: "cidade" },
    ],
  },
  {
    a: "humano",
    b: "ceu",
    preferCatalog: ["Sonhador", "Astrônomo", "Piloto"],
    organic: [
      { name: "Observador do Céu", emoji: "☁️", cat: "abstratos" },
    ],
  },
  {
    a: "humano",
    b: "tempo",
    preferCatalog: ["Viajante do Tempo", "Ancião", "Historiador", "Relojoeiro"],
    organic: [
      { name: "Crononauta", emoji: "⏳", cat: "espaco" },
    ],
  },
  {
    a: "humano",
    b: "amor",
    preferCatalog: ["Casal", "Romance", "Alma Gêmea", "Cupido"],
    organic: [
      { name: "Apaixonado", emoji: "❤️", cat: "abstratos" },
    ],
  },
  // ---- Murim & Cultivo ----
  {
    a: "murim",
    b: "tempestade",
    preferCatalog: ["Tribulação Celestial", "Nuvem Voadora", "Dragão da Tempestade", "Domínio do Trovão"],
    organic: [
      { name: "Raio da Tribulação", emoji: "⛈️", cat: "murim" },
      { name: "Tormenta de Qi", emoji: "🌀", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "guerra",
    preferCatalog: ["Lâmina de Qi", "Espada Espiritual", "Palma do Dragão", "Punho do Trovão"],
    organic: [
      { name: "Aura Marcial", emoji: "💫", cat: "murim" },
      { name: "Golpe de Qi", emoji: "💥", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "dragao",
    preferCatalog: ["Dragão Celestial", "Dragão de Jade", "Palma do Dragão", "Respiração do Dragão"],
    organic: [
      { name: "Espírito do Dragão", emoji: "🐉", cat: "murim" },
      { name: "Selo do Dragão", emoji: "🐲", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "planta",
    preferCatalog: ["Ginseng Milenar", "Lótus de Jade", "Vale das Ervas", "Bambu Espiritual"],
    organic: [
      { name: "Erva Espiritual", emoji: "🌿", cat: "murim" },
      { name: "Chá de Qi", emoji: "🍵", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "comida",
    preferCatalog: ["Pílula de Cultivo", "Pílula da Longevidade", "Chá Espiritual", "Sopa Espiritual"],
    organic: [
      { name: "Elixir Marcial", emoji: "🧪", cat: "murim" },
      { name: "Fruto do Dao", emoji: "🍑", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "montanha",
    preferCatalog: ["Wudang", "Monte Hua", "Sábio da Montanha", "Caverna da Meditação"],
    organic: [
      { name: "Pico dos Imortais", emoji: "⛰️", cat: "murim" },
      { name: "Cume do Dao", emoji: "🏔️", cat: "murim" },
    ],
  },
  // ---- Novas regras criativas v2.4 (cobrindo lacunas & noMatch plausíveis!) ----
  {
    a: "tempestade",
    b: "agua",
    preferCatalog: ["Tempestade Tropical", "Tsunami", "Furacão", "Encontro das Águas"],
    organic: [
      { name: "Tormenta do Lago", emoji: "⛈️", cat: "natureza" },
      { name: "Tromba d'Água", emoji: "🌊", cat: "natureza" },
    ],
  },
  {
    a: "tempestade",
    b: "terra",
    preferCatalog: ["Tempestade Tropical", "Tempestade de Areia", "Avalanche", "Lama"],
    organic: [
      { name: "Tempestade de Lama", emoji: "🌧️", cat: "natureza" },
      { name: "Erosão Selvagem", emoji: "⛰️", cat: "natureza" },
    ],
  },
  {
    a: "mar",
    b: "planta",
    preferCatalog: ["Recife de Coral", "Floresta de Algas", "Algas", "Coral"],
    organic: [
      { name: "Jardim Submarino", emoji: "🪸", cat: "mar" },
      { name: "Kelp Sagrado", emoji: "🌿", cat: "mar" },
    ],
  },
  {
    a: "fogo",
    b: "comida",
    preferCatalog: ["Churrasco", "Pipoca", "Pão", "Caramelo", "Fondue"],
    organic: [
      { name: "Prato Flamejante", emoji: "🔥", cat: "comida" },
      { name: "Assado Dourado", emoji: "🍖", cat: "comida" },
    ],
  },
  {
    a: "gelo",
    b: "comida",
    preferCatalog: ["Sorvete", "Açaí na Tigela", "Gelato", "Chá Gelado"],
    organic: [
      { name: "Sobremesa Polar", emoji: "🍨", cat: "comida" },
      { name: "Caldo Congelado", emoji: "🧊", cat: "comida" },
    ],
  },
  {
    a: "agua",
    b: "comida",
    preferCatalog: ["Sopa", "Chá", "Caldo Verde", "Massa", "Ramen"],
    organic: [
      { name: "Caldo Aromático", emoji: "🍲", cat: "comida" },
      { name: "Infusão Fresca", emoji: "🍵", cat: "comida" },
    ],
  },
  {
    a: "musica",
    b: "brasil",
    preferCatalog: ["Samba", "Bossa Nova", "Frevo", "Forró", "Sertanejo", "Axé", "Choro"],
    organic: [
      { name: "Roda de Samba", emoji: "🥁", cat: "brasil" },
      { name: "Canto Brasileiro", emoji: "🎶", cat: "brasil" },
    ],
  },
  {
    a: "comida",
    b: "brasil",
    preferCatalog: ["Feijoada", "Acarajé", "Moqueca", "Pão de Queijo", "Brigadeiro", "Coxinha", "Paçoca"],
    organic: [
      { name: "Prato Regional", emoji: "🍲", cat: "brasil" },
      { name: "Tempero da Terra", emoji: "🌶️", cat: "brasil" },
    ],
  },
  {
    a: "animal",
    b: "brasil",
    preferCatalog: ["Onça-Pintada", "Capivara", "Arara", "Tucano", "Lobo-Guará", "Tatu-Bola", "Tamanduá-Bandeira"],
    organic: [
      { name: "Fera da Mata", emoji: "🐆", cat: "brasil" },
      { name: "Espírito Pantaneiro", emoji: "🦜", cat: "brasil" },
    ],
  },
  {
    a: "festa",
    b: "brasil",
    preferCatalog: ["Carnaval", "Festa Junina", "Escola de Samba", "Trio Elétrico", "Quadrilha"],
    organic: [
      { name: "Folia Brasileira", emoji: "🎉", cat: "brasil" },
      { name: "Arraial Dourado", emoji: "🎊", cat: "brasil" },
    ],
  },
  {
    a: "murim",
    b: "fogo",
    preferCatalog: ["Chama Sagrada", "Chama de Jade", "Fornalha de Pílulas", "Fogo do Dragão"],
    organic: [
      { name: "Chama Espiritual", emoji: "🔥", cat: "murim" },
      { name: "Punho Flamejante", emoji: "👊", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "gelo",
    preferCatalog: ["Gelo Eterno", "Tigre Branco", "Lâmina de Qi", "Dragão de Gelo"],
    organic: [
      { name: "Palma Glacial", emoji: "❄️", cat: "murim" },
      { name: "Qi de Geada", emoji: "🧊", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "raio",
    preferCatalog: ["Tribulação Celestial", "Relâmpago Divino", "Punho do Trovão", "Lança do Trovão"],
    organic: [
      { name: "Corpo do Trovão", emoji: "⚡", cat: "murim" },
      { name: "Golpe Celestial", emoji: "🌩️", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "sombra",
    preferCatalog: ["Seita Demoníaca", "Assassino das Sombras", "Aura Assassina", "Solo Leveling"],
    organic: [
      { name: "Manto da Sombra", emoji: "🌑", cat: "murim" },
      { name: "Passo Oculto", emoji: "👤", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "guerra",
    preferCatalog: ["Torneio Murim", "Arena de Duelo", "Espada Espiritual", "Grande Mestre", "Monge Guerreiro"],
    organic: [
      { name: "Duelo de Seitas", emoji: "⚔️", cat: "murim" },
      { name: "Arte da Guerra", emoji: "🛡️", cat: "murim" },
    ],
  },
  {
    a: "murim",
    b: "animal",
    preferCatalog: ["Mestre das Bestas", "Dragão Azure", "Fênix de Jade", "Tigre Branco", "Tartaruga Negra"],
    organic: [
      { name: "Besta Espiritual", emoji: "🐾", cat: "murim" },
      { name: "Fera Milenar", emoji: "🐅", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "fogo",
    preferCatalog: ["Chama Sagrada", "Fornalha de Pílulas", "Chama de Jade"],
    organic: [
      { name: "Qi Flamejante", emoji: "🔥", cat: "murim" },
      { name: "Centelha Interna", emoji: "✨", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "gelo",
    preferCatalog: ["Gelo Eterno", "Dragão de Gelo", "Lótus de Jade"],
    organic: [
      { name: "Qi Glacial", emoji: "❄️", cat: "murim" },
      { name: "Sopro de Jade", emoji: "🧊", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "agua",
    preferCatalog: ["Nascente Espiritual", "Chá Espiritual", "Lago Sagrado"],
    organic: [
      { name: "Qi Fluido", emoji: "💧", cat: "murim" },
      { name: "Onda Interna", emoji: "🌊", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "vento",
    preferCatalog: ["Passo Fantasma", "Espada Voadora", "Nuvem Voadora"],
    organic: [
      { name: "Qi Celestial", emoji: "🌬️", cat: "murim" },
      { name: "Leveza das Nuvens", emoji: "☁️", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "terra",
    preferCatalog: ["Formação Espiritual", "Pedra Espiritual", "Corpo Dourado"],
    organic: [
      { name: "Qi da Terra", emoji: "🪨", cat: "murim" },
      { name: "Pilar Espiritual", emoji: "⛰️", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "sombra",
    preferCatalog: ["Aura Assassina", "Seita Demoníaca", "Demônio Celestial"],
    organic: [
      { name: "Qi Demoníaco", emoji: "🌑", cat: "murim" },
      { name: "Névoa Sombria", emoji: "💨", cat: "murim" },
    ],
  },
  {
    a: "qi",
    b: "luz",
    preferCatalog: ["Caminho da Luz", "Harmonia Celestial", "Soberano Celestial"],
    organic: [
      { name: "Qi Dourado", emoji: "✨", cat: "murim" },
      { name: "Aura Sagrada", emoji: "🌟", cat: "murim" },
    ],
  },
  {
    a: "espaco",
    b: "magia",
    preferCatalog: ["Portal", "Multiverso", "Vazio Primordial", "Buraco de Minhoca"],
    organic: [
      { name: "Fenda Cósmica", emoji: "🌌", cat: "espaco" },
      { name: "Magia Estelar", emoji: "✨", cat: "espaco" },
    ],
  },
  {
    a: "tempo",
    b: "magia",
    preferCatalog: ["Regressão Temporal", "Ampulheta", "Eternidade", "Reencarnação"],
    organic: [
      { name: "Eco do Tempo", emoji: "⏳", cat: "sobrenatural" },
      { name: "Feitiço Antigo", emoji: "🕰️", cat: "sobrenatural" },
    ],
  },
  {
    a: "arte",
    b: "tecnologia",
    preferCatalog: ["Holograma", "Cinema", "Fotografia", "Impressora 3D", "Videogame"],
    organic: [
      { name: "Arte Digital", emoji: "🎨", cat: "tecnologia" },
      { name: "Tela Luminosa", emoji: "💡", cat: "tecnologia" },
    ],
  },
  {
    a: "ouro",
    b: "dragao",
    preferCatalog: ["Tesouro", "Armadura Dourada", "Núcleo Dourado", "El Dorado"],
    organic: [
      { name: "Hoard Dourado", emoji: "💰", cat: "sobrenatural" },
      { name: "Escama Dourada", emoji: "🐉", cat: "sobrenatural" },
    ],
  },
  {
    a: "veneno",
    b: "guerra",
    preferCatalog: ["Veneno das Mil Flores", "Seita do Veneno", "Assassino das Sombras"],
    organic: [
      { name: "Flecha Envenenada", emoji: "🏹", cat: "sobrenatural" },
      { name: "Lâmina Tóxica", emoji: "🧪", cat: "sobrenatural" },
    ],
  },
  {
    a: "sombra",
    b: "guerra",
    preferCatalog: ["Ninja", "Assassino das Sombras", "Solo Leveling", "Aura Assassina"],
    organic: [
      { name: "Guerreiro Noturno", emoji: "🥷", cat: "sobrenatural" },
      { name: "Emboscada Sombria", emoji: "🌑", cat: "sobrenatural" },
    ],
  },
  {
    a: "luz",
    b: "guerra",
    preferCatalog: ["Caminho da Luz", "Excalibur", "Cavaleiro", "Aliança Ortodoxa"],
    organic: [
      { name: "Paladino Solar", emoji: "⚔️", cat: "sobrenatural" },
      { name: "Escudo Radiante", emoji: "🛡️", cat: "sobrenatural" },
    ],
  },
  {
    a: "pedra",
    b: "cidade",
    preferCatalog: ["Muralha", "Castelo", "Ponte", "Torre de Vigia", "Pirâmide"],
    organic: [
      { name: "Fortaleza Antiga", emoji: "🏰", cat: "cidade" },
      { name: "Calçada de Pedra", emoji: "🧱", cat: "cidade" },
    ],
  },
  {
    a: "raio",
    b: "terra",
    preferCatalog: ["Vidro", "Fulgurito", "Terremoto", "Minério"],
    organic: [
      { name: "Solo Magnetizado", emoji: "⚡", cat: "natureza" },
      { name: "Cratera Elétrica", emoji: "💥", cat: "natureza" },
    ],
  },
];

// Indexa regras por par de traços para busca O(1)
const ruleIndex = new Map<string, OrganicRule[]>();
for (const r of ORGANIC_RULES) {
  const k1 = `${r.a}|${r.b}`;
  const k2 = `${r.b}|${r.a}`;
  if (!ruleIndex.has(k1)) ruleIndex.set(k1, []);
  ruleIndex.get(k1)!.push(r);
  if (k2 !== k1) {
    if (!ruleIndex.has(k2)) ruleIndex.set(k2, []);
    ruleIndex.get(k2)!.push(r);
  }
}

// ---------- Acúmulo natural X + X (ponte pro catálogo, sem inventar "Mega X") ----------

const SELF_MERGE_BRIDGE: Record<string, string> = {
  agua: "Lago",
  lago: "Mar",
  mar: "Oceano",
  rio: "Delta",
  fogo: "Vulcão",
  vento: "Tornado",
  terra: "Continente",
  pedra: "Rocha",
  rocha: "Montanha",
  pedregulho: "Montanha",
  montanha: "Cordilheira",
  areia: "Deserto",
  neve: "Nevasca",
  gelo: "Geleira",
  nuvem: "Tempestade",
  chuva: "Tempestade",
  onda: "Tsunami",
  planta: "Jardim",
  flor: "Buquê",
  arvore: "Floresta",
  floresta: "Selva",
  ilha: "Arquipélago",
  tijolo: "Parede",
  parede: "Muralha",
  casa: "Vila",
  vila: "Cidade",
  cidade: "Continente",
  humano: "Família",
  espada: "Guerra",
  livro: "Biblioteca",
  musica: "Sinfonia",
  estrela: "Constelação",
  constelacao: "Galáxia",
  galaxia: "Universo",
  universo: "Multiverso",
  tempo: "Eternidade",
  espelho: "Infinito",
  portal: "Multiverso",
  qi: "Dantian",
  cultivador: "Seita",
  samba: "Carnaval",
  dragao: "Reino",
  peixe: "Cardume",
  passaro: "Bando",
  molecula: "Célula",
  celula: "Vida",
  semente: "Planta",
  madeira: "Casa",
  ouro: "Tesouro",
  moeda: "Dinheiro",
  raio: "Tempestade",
  trovao: "Tempestade",
  lama: "Pântano",
  poeira: "Tempestade de Areia",
  fumaca: "Nuvem",
  muralha: "Castelo",
  castelo: "Fortaleza",
  ninja: "Seita",
  lente: "Binóculos",
  "super saiyajin": "Super Saiyajin 2",
  "super saiyajin 2": "Super Saiyajin 3",
  "super saiyajin 3": "Super Saiyajin 4",
};

// ---------- Rotas temáticas específicas (Nárnia, Rei da Noite, Megazord, Portal) ----------

interface SpecificPairRule {
  matchA: string[];
  matchB: string[];
  preferCatalog?: string[];
  organic?: OrganicCandidate;
}

const SPECIFIC_PAIR_RULES: SpecificPairRule[] = [
  // Nárnia (Leão + Bruxa / Leão + Neve / Guarda-Roupa + Magia ou Neve)
  {
    matchA: ["leao"],
    matchB: ["bruxa", "neve", "gelo", "magia", "guarda-roupa"],
    organic: { name: "Nárnia", emoji: "🦁", cat: "cultura-pop" },
  },
  {
    matchA: ["guarda-roupa"],
    matchB: ["neve", "gelo", "magia", "floresta", "bruxa", "leao"],
    organic: { name: "Nárnia", emoji: "🦁", cat: "cultura-pop" },
  },
  {
    matchA: ["madeira"],
    matchB: ["casa", "espelho", "bruxa"],
    organic: { name: "Guarda-Roupa", emoji: "🚪", cat: "cidade" },
  },
  // Rei da Noite (prefixo "Rei" legítimo!)
  {
    matchA: ["rei"],
    matchB: ["gelo", "neve", "noite", "sombra", "inverno", "escuridao", "morte"],
    organic: { name: "Rei da Noite", emoji: "❄️", cat: "cultura-pop" },
  },
  // Megazord (prefixo "Mega" canônico!)
  {
    matchA: ["robo"],
    matchB: ["dinossauro", "dragao", "heroi", "leao", "tigre"],
    organic: { name: "Megazord", emoji: "🤖", cat: "cultura-pop" },
  },
  // Portal (o jogo — ponte direta para Portal no catálogo!)
  {
    matchA: ["jogo", "laser", "ciencia", "computador"],
    matchB: ["espaco", "planeta", "universo", "galaxia", "magia", "buraco negro", "tecnologia"],
    preferCatalog: ["Portal"],
  },
  // Easter eggs v2.4 (games, animes, mitologia & cultura pop — sempre no catálogo 10k!)
  {
    matchA: ["raposa"],
    matchB: ["ilha", "maca", "portal", "caixa"],
    preferCatalog: ["Crash Bandicoot"],
  },
  {
    matchA: ["cacador", "masmorra", "monarca das sombras"],
    matchB: ["sombra", "sistema", "rei", "exercito"],
    preferCatalog: ["Solo Leveling"],
  },
  {
    matchA: ["dragon ball", "kamehameha", "super saiyajin", "shenlong"],
    matchB: ["luta", "dragao", "estrela", "poder"],
    preferCatalog: ["Dragon Ball Z", "Dragon Ball"],
  },
  {
    matchA: ["ninja", "sharingan", "rasengan"],
    matchB: ["raposa", "vento", "sombra", "vila"],
    preferCatalog: ["Naruto"],
  },
  {
    matchA: ["espada"],
    matchB: ["pedra", "lago", "rei"],
    preferCatalog: ["Excalibur"],
  },
  {
    matchA: ["zeus"],
    matchB: ["montanha", "ceu", "aguia"],
    preferCatalog: ["Olimpo"],
  },
  {
    matchA: ["odin"],
    matchB: ["guerreiro", "espada", "corvo"],
    preferCatalog: ["Valhalla"],
  },
  {
    matchA: ["poseidon"],
    matchB: ["cidade", "tridente", "ilha"],
    preferCatalog: ["Atlântida"],
  },
  {
    matchA: ["ouro"],
    matchB: ["selva", "cidade", "amazonia"],
    preferCatalog: ["El Dorado"],
  },
  {
    matchA: ["computador"],
    matchB: ["pilula", "mundo", "codigo"],
    preferCatalog: ["Matrix"],
  },
  // Novos bônus v2.4 final (Buraco Branco, Minato Namikaze, Goku)
  {
    matchA: ["buraco negro"],
    matchB: ["luz", "espelho", "tempo"],
    preferCatalog: ["Buraco Branco"],
  },
  {
    matchA: ["naruto", "rasengan"],
    matchB: ["raio", "tempo", "relampago"],
    preferCatalog: ["Minato Namikaze"],
  },
  {
    matchA: ["goku"],
    matchB: ["dragon ball", "raio", "estrela", "luta"],
    preferCatalog: ["Super Saiyajin", "Kamehameha"],
  },
  {
    matchA: ["sun wukong"],
    matchB: ["espaco", "estrela", "galaxia"],
    preferCatalog: ["Goku"],
  },
  // Backup orgânico dos operadores do playtest v2.5
  {
    matchA: ["dragon ball z", "dragon ball"],
    matchB: ["humano", "nuvem voadora"],
    preferCatalog: ["Goku"],
  },
  {
    matchA: ["dragon ball z"],
    matchB: ["fogo", "raio", "ouro"],
    preferCatalog: ["Super Saiyajin", "Kamehameha"],
  },
  {
    matchA: ["minato namikaze"],
    matchB: ["humano"],
    preferCatalog: ["Naruto"],
  },
  {
    matchA: ["ceu limpo", "ceu"],
    matchB: ["fogo"],
    preferCatalog: ["Sol"],
  },
  {
    matchA: ["fogo"],
    matchB: ["ovo de dragao"],
    preferCatalog: ["Dragão"],
  },
];

export function resolveOrganicFusion(
  a: OrganicInputItem,
  b: OrganicInputItem,
  pairKeyStr: string,
  alreadyTakenNames: Set<string>,
): OrganicResult {
  const normA = normStr(a.name);
  const normB = normStr(b.name);
  const catMap = getCatalogByNorm();

  // 0) Acúmulo natural X + X (ex: Rocha+Rocha -> Montanha, Nuvem+Nuvem -> Tempestade)
  if (a.id === b.id) {
    const targetName = SELF_MERGE_BRIDGE[normA];
    if (targetName) {
      const idx = catMap.get(normStr(targetName));
      if (idx !== undefined && idx !== a.id) {
        return { kind: "catalog", catalogId: idx };
      }
    }
    return null;
  }

  // 0.5) Rotas temáticas específicas (incluindo Nárnia, Rei da Noite, Megazord, Portal)
  for (const sp of SPECIFIC_PAIR_RULES) {
    const direct =
      (sp.matchA.includes(normA) && sp.matchB.includes(normB)) ||
      (sp.matchA.includes(normB) && sp.matchB.includes(normA));
    if (!direct) continue;
    if (sp.preferCatalog) {
      for (const cn of sp.preferCatalog) {
        const idx = catMap.get(normStr(cn));
        if (idx !== undefined && idx !== a.id && idx !== b.id) {
          return { kind: "catalog", catalogId: idx };
        }
      }
    }
    if (sp.organic && isCleanOrganicName(sp.organic.name)) {
      const existing = catMap.get(normStr(sp.organic.name));
      if (existing !== undefined) return { kind: "catalog", catalogId: existing };
      return {
        kind: "organic",
        id: `g:${slugify(sp.organic.name)}`,
        name: sp.organic.name,
        emoji: sp.organic.emoji,
        cat: sp.organic.cat,
      };
    }
  }

  // TRAVA 1: Nunca funde sintético + sintético (impede empilhamento infinito!)
  if (a.generated && b.generated) {
    return null;
  }

  const ta = extractTraits(a);
  const tb = extractTraits(b);

  // Coleta regras correspondentes priorizando traços PRIMÁRIOS (semântica real!)
  const primaryMatches: OrganicRule[] = [];
  const mixedMatches: OrganicRule[] = [];
  const seenRules = new Set<OrganicRule>();

  for (const x of ta.primary) {
    for (const y of tb.primary) {
      if (x === y) continue;
      const list = ruleIndex.get(`${x}|${y}`);
      if (list) {
        for (const r of list) {
          if (!seenRules.has(r)) {
            seenRules.add(r);
            primaryMatches.push(r);
          }
        }
      }
    }
  }

  // Se um lado não teve traço primário específico, só usa categoria secundária nesse lado (impede vazamento ex.: Humano -> "cidade"!)
  if (primaryMatches.length === 0 && (ta.primary.size === 0 || tb.primary.size === 0)) {
    const effA = ta.primary.size > 0 ? ta.primary : ta.all;
    const effB = tb.primary.size > 0 ? tb.primary : tb.all;
    for (const x of effA) {
      for (const y of effB) {
        if (x === y) continue;
        // Exige que pelo menos UM dos traços seja primário (nunca secundário × secundário genérico)
        if (!ta.primary.has(x) && !tb.primary.has(y)) continue;
        const list = ruleIndex.get(`${x}|${y}`);
        if (list) {
          for (const r of list) {
            if (!seenRules.has(r)) {
              seenRules.add(r);
              mixedMatches.push(r);
            }
          }
        }
      }
    }
  }

  const matchedRules = primaryMatches.length > 0 ? primaryMatches : mixedMatches;
  if (matchedRules.length === 0) {
    // Sem relação temática real -> não funde!
    return null;
  }

  const h = hashPair(pairKeyStr);

  // 1) Tenta primeiro a ponte para um item REAL do catálogo de 5.000 itens!
  const catalogHits: number[] = [];
  for (const rule of matchedRules) {
    if (!rule.preferCatalog) continue;
    for (const targetName of rule.preferCatalog) {
      const tn = normStr(targetName);
      if (tn === normA || tn === normB) continue;
      const idx = catMap.get(tn);
      if (idx !== undefined && !catalogHits.includes(idx)) {
        catalogHits.push(idx);
      }
    }
  }

  if (catalogHits.length > 0) {
    // Regras de divindade mantêm o candidato #1 canônico (ex: Zeus + Oceano -> Poseidon!)
    const hasGodRule = matchedRules.some((r) => r.a === "deus" || r.b === "deus");
    if (hasGodRule || catalogHits.length === 1) {
      return { kind: "catalog", catalogId: catalogHits[0]! };
    }
    const startIdx = h % catalogHits.length;
    let picked = catalogHits[startIdx]!;
    for (let i = 0; i < catalogHits.length; i++) {
      const candId = catalogHits[(startIdx + i) % catalogHits.length]!;
      const candName =
        candId < ITEMS.length
          ? (CLEANUP_OVERRIDES[candId]?.name ?? ITEMS[candId]?.[0] ?? "")
          : (ITEMS_V23[candId - ITEMS.length]?.[0] ?? "");
      if (candName && !alreadyTakenNames.has(normStr(candName))) {
        picked = candId;
        break;
      }
    }
    return { kind: "catalog", catalogId: picked };
  }

  // TRAVA 3: Se um dos pais já era gerado e não conectou a um item real do catálogo,
  // só permite 1 geração limpa se o nome do pai gerado ainda for simples (<= 2 palavras)
  if (a.generated || b.generated) {
    const genItem = a.generated ? a : b;
    const genWords = normStr(genItem.name).split(/[^a-z0-9]+/).filter(Boolean);
    if (genWords.length > 2) return null;
  }

  // 2) Escolhe um resultado orgânico curado das regras correspondentes
  const organicPool: OrganicCandidate[] = [];
  const seenNames = new Set<string>();
  for (const rule of matchedRules) {
    for (const cand of rule.organic) {
      const cn = normStr(cand.name);
      if (cn === normA || cn === normB) continue;
      if (seenNames.has(cn)) continue;
      if (!isCleanOrganicName(cand.name)) continue;
      seenNames.add(cn);
      organicPool.push(cand);
    }
  }

  if (organicPool.length === 0) return null;

  // Prioriza um candidato ainda não criado se possível, mantendo determinismo pelo hash
  const start = h % organicPool.length;
  let chosen: OrganicCandidate | null = null;
  for (let i = 0; i < organicPool.length; i++) {
    const cand = organicPool[(start + i) % organicPool.length]!;
    if (!alreadyTakenNames.has(normStr(cand.name))) {
      chosen = cand;
      break;
    }
  }
  if (!chosen) {
    chosen = organicPool[start]!;
  }

  // Se por acaso o nome escolhido já existe no catálogo, devolve o item do catálogo!
  const existingCat = catMap.get(normStr(chosen.name));
  if (existingCat !== undefined) {
    return { kind: "catalog", catalogId: existingCat };
  }

  return {
    kind: "organic",
    id: `g:${slugify(chosen.name)}`,
    name: chosen.name,
    emoji: chosen.emoji,
    cat: chosen.cat,
  };
}
