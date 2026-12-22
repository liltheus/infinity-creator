// Testes automatizados do ∞ Infinity Creator ∞ v2.6 (10.050 itens, Infinite Craft clássicos, operadores, 50 conquistas).
// Created by Mlos
import assert from "node:assert/strict";
import {
  ALL_ITEMS,
  CATALOG_SIZE,
  combine,
  computeAchievements,
  computeDailyStreak,
  findSmartHint,
  freshSave,
  getDailyChallenge,
  getDailyMinSteps,
  itemInfo,
  knownParents,
  migrateSave,
  type SaveData,
} from "../src/game.ts";
import { isCleanOrganicName, normStr } from "../src/organic.ts";
import { validateCatalogV23 } from "./validate_catalog.ts";

function findCatId(name: string): number {
  const n = normStr(name);
  const idx = ALL_ITEMS.findIndex((r) => normStr(r[0]) === n);
  assert.ok(idx >= 0, `Item esperado no catálogo não encontrado: ${name}`);
  return idx;
}

// 0) Validação global do catálogo v2.6 (10.050, BFS efetivo 100%, teto sufixo/emoji, concordância, custos, 50 conquistas)
validateCatalogV23();
assert.equal(CATALOG_SIZE, 10050);

let save = freshSave();

// 1) Fusão direcional nos básicos: Água ↔ Fogo + Fogo ↔ Oceano (NOVO espelho!)
const agua = findCatId("Água");
const fogo = findCatId("Fogo");
const oceano = findCatId("Oceano");

const r1a = combine(save, agua, fogo);
assert.equal(r1a.noMatch, false);
assert.equal(r1a.isDirected, true);
assert.equal(r1a.hasUndiscoveredMirror, true, "Água→Fogo deve sinalizar Par Espelho disponível ao inverter!");
assert.equal(itemInfo(r1a.save, r1a.resultId!).name, "Vapor");
const r1b = combine(r1a.save, fogo, agua);
assert.equal(r1b.noMatch, false);
assert.equal(r1b.isDirected, true);
assert.equal(r1b.isMirrorDiscovery, true, "Inverter Água->Fogo para Fogo->Água deve disparar Par Espelho!");
assert.equal(r1b.hasUndiscoveredMirror, false, "Após descobrir o espelho, hasUndiscoveredMirror deve ser false!");
assert.equal(itemInfo(r1b.save, r1b.resultId!).name, "Água Fervente");
const ferventeParents = knownParents(r1b.save, r1b.resultId!);
assert.ok(ferventeParents.some((p) => p.directed && p.a === fogo && p.b === agua));

// Novo espelho: Fogo ↔ Oceano
const rfo1 = combine(r1b.save, fogo, oceano);
assert.equal(rfo1.isDirected, true);
assert.equal(itemInfo(rfo1.save, rfo1.resultId!).name, "Vulcão Submarino");
const rfo2 = combine(rfo1.save, oceano, fogo);
assert.equal(rfo2.isDirected, true);
assert.equal(rfo2.isMirrorDiscovery, true, "Fogo↔Oceano deve disparar Par Espelho!");
assert.equal(itemInfo(rfo2.save, rfo2.resultId!).name, "Ilha Vulcânica");
save = rfo2.save;
console.log("PASS 1: Direcional básicos OK (Água↔Fogo & Fogo↔Oceano = Vulcão Submarino / Ilha Vulcânica)");

// 2) Ramo Murim & Cultivo direcional (incluindo NOVOS espelhos Dragão↔Yin Yang, Sun Wukong↔Dragão e Trovão do Dragão!)
const wukong = findCatId("Sun Wukong");
const tempestade = findCatId("Tempestade");
const dragao = findCatId("Dragão");
const lagoSagrado = findCatId("Lago Sagrado");
const yin = findCatId("Yin");
const yang = findCatId("Yang");
const yinYang = findCatId("Yin Yang");

const rw1 = combine(save, wukong, tempestade);
assert.equal(itemInfo(rw1.save, rw1.resultId!).name, "Nuvem Voadora");
const rw2 = combine(rw1.save, tempestade, wukong);
assert.equal(itemInfo(rw2.save, rw2.resultId!).name, "Tribulação Celestial");
assert.equal(rw2.isMirrorDiscovery, true);

// Novo espelho: Sun Wukong ↔ Dragão
const rwd1 = combine(rw2.save, wukong, dragao);
assert.equal(rwd1.isDirected, true);
assert.equal(itemInfo(rwd1.save, rwd1.resultId!).name, "Rei Dragão dos Mares");
const rwd2 = combine(rwd1.save, dragao, wukong);
assert.equal(rwd2.isDirected, true);
assert.equal(rwd2.isMirrorDiscovery, true, "Sun Wukong↔Dragão deve disparar Par Espelho!");
assert.equal(itemInfo(rwd2.save, rwd2.resultId!).name, "Armadura Dourada");

// Novo espelho: Dragão ↔ Yin Yang
const rdy1 = combine(rwd2.save, dragao, yinYang);
assert.equal(rdy1.isDirected, true);
assert.equal(itemInfo(rdy1.save, rdy1.resultId!).name, "Dragão do Equilíbrio");
const rdy2 = combine(rdy1.save, yinYang, dragao);
assert.equal(rdy2.isDirected, true);
assert.equal(rdy2.isMirrorDiscovery, true, "Dragão↔Yin Yang deve disparar Par Espelho!");
assert.equal(itemInfo(rdy2.save, rdy2.resultId!).name, "Harmonia Dracônica");

// Dragão ↔ Tempestade agora dá Dragão da Tempestade / Trovão do Dragão (Tribulação fica em profundidade >= 7!)
const rd1 = combine(rdy2.save, dragao, tempestade);
assert.equal(itemInfo(rd1.save, rd1.resultId!).name, "Dragão da Tempestade");
const rd2 = combine(rd1.save, tempestade, dragao);
assert.equal(itemInfo(rd2.save, rd2.resultId!).name, "Trovão do Dragão");
assert.equal(rd2.isMirrorDiscovery, true);

const rl1 = combine(rd2.save, dragao, lagoSagrado);
assert.equal(itemInfo(rl1.save, rl1.resultId!).name, "Nascente Espiritual");
const rl2 = combine(rl1.save, lagoSagrado, dragao);
assert.equal(itemInfo(rl2.save, rl2.resultId!).name, "Dragão de Jade");

const ry1 = combine(rl2.save, yin, yang);
assert.equal(itemInfo(ry1.save, ry1.resultId!).name, "Yin Yang");
const ry2 = combine(ry1.save, yang, yin);
assert.equal(itemInfo(ry2.save, ry2.resultId!).name, "Harmonia Celestial");
save = ry2.save;
console.log("PASS 2: Murim direcional + 3 novos espelhos OK (Dragão↔Yin Yang, Sun Wukong↔Dragão, Dragão↔Tempestade=Trovão do Dragão)");

// 3) Rotas rápidas de Vida, Animal e Animais
const lago = findCatId("Lago");
const raio = findCatId("Raio");
const campo = findCatId("Campo");
const vento = findCatId("Vento");
const areia = findCatId("Areia");
const flor = findCatId("Flor");
const sol = findCatId("Sol");
const humano = findCatId("Humano");
const lobo = findCatId("Lobo");
const casa = findCatId("Casa");
const leao = findCatId("Leão");

const rVida = combine(save, lago, raio);
assert.equal(itemInfo(rVida.save, rVida.resultId!).name, "Vida");
const rAnimal = combine(rVida.save, rVida.resultId!, campo);
assert.equal(itemInfo(rAnimal.save, rAnimal.resultId!).name, "Animal");
const rPeixe = combine(rAnimal.save, rVida.resultId!, agua);
assert.equal(itemInfo(rPeixe.save, rPeixe.resultId!).name, "Peixe");
const rPassaro = combine(rPeixe.save, rVida.resultId!, vento);
assert.equal(itemInfo(rPassaro.save, rPassaro.resultId!).name, "Pássaro");
const rCobra = combine(rPassaro.save, rVida.resultId!, areia);
assert.equal(itemInfo(rCobra.save, rCobra.resultId!).name, "Cobra");
const rAbelha = combine(rCobra.save, flor, sol);
assert.equal(itemInfo(rAbelha.save, rAbelha.resultId!).name, "Abelha");
const rCachorro = combine(rAbelha.save, humano, lobo);
assert.equal(itemInfo(rCachorro.save, rCachorro.resultId!).name, "Cachorro");
const rGato = combine(rCachorro.save, casa, leao);
assert.equal(itemInfo(rGato.save, rGato.resultId!).name, "Gato");
save = rGato.save;
console.log("PASS 3: Rotas rápidas Vida, Animal & Animais OK (Peixe, Pássaro, Cobra, Abelha, Cachorro, Gato)");

// 4) Emojis corrigidos v2.3 & Zeus→Oceano / Pedra↔Árvore direcional
const cinza = findCatId("Cinza");
const vapor = findCatId("Vapor");
const amazonia = findCatId("Amazônia");
assert.equal(itemInfo(save, cinza).emoji, "⚱️");
assert.equal(itemInfo(save, vapor).emoji, "♨️");
assert.equal(itemInfo(save, amazonia).emoji, "🌳");
assert.ok(!itemInfo(save, findCatId("Poeira")).emoji.includes("\u{1F32B}"));
assert.ok(!itemInfo(save, lagoSagrado).emoji.includes("\u{1F6D0}"));

const zeus = findCatId("Zeus");
const rz1 = combine(save, zeus, oceano);
assert.equal(itemInfo(rz1.save, rz1.resultId!).name, "Poseidon");
const pedra = findCatId("Pedra");
const arvore = findCatId("Árvore");
const rp1 = combine(rz1.save, pedra, arvore);
assert.equal(itemInfo(rp1.save, rp1.resultId!).name, "Machado");
const rp2 = combine(rp1.save, arvore, pedra);
assert.equal(itemInfo(rp2.save, rp2.resultId!).name, "Raiz na Rocha");
console.log("PASS 4: Emojis v2.3 + Zeus→Oceano=Poseidon + Pedra→Árvore=Machado | Árvore→Pedra=Raiz na Rocha");

// 5) Multi-categorias verificadas (inclui Cultivador agora em murim!)
const feijoada = itemInfo(save, findCatId("Feijoada"));
assert.ok(feijoada.cats.includes("brasil") && feijoada.cats.includes("comida"));
const amz = itemInfo(save, amazonia);
assert.ok(amz.cats.includes("brasil") && amz.cats.includes("natureza") && amz.cats.includes("lugares"));
const drg = itemInfo(save, dragao);
assert.ok(drg.cats.includes("sobrenatural") && drg.cats.includes("animais") && drg.cats.includes("murim"));
const wk = itemInfo(save, wukong);
assert.ok(wk.cats.includes("murim") && wk.cats.includes("animais"));
const cult = itemInfo(save, findCatId("Cultivador"));
assert.equal(cult.cat, "murim", "Cultivador agora é nativamente murim (separado de Lavrador 1843)");
assert.ok(cult.cats.includes("murim"), "Cultivador deve pertencer à categoria murim");
const lavrador = itemInfo(save, 1843);
assert.equal(lavrador.name, "Lavrador");
assert.equal(lavrador.emoji, "🌾");
assert.equal(itemInfo(save, 189).name, "Encontro Romântico");
assert.equal(itemInfo(save, 916).emoji, "🪟");
assert.equal(itemInfo(save, 1037).emoji, "💾");
assert.equal(itemInfo(save, 1290).emoji, "⛏️");
console.log("PASS 5: Multi-categorias & revisões base 0..4999 OK (Lavrador 1843, Encontro Romântico, Vidraça🪟, Chip💾, Minério⛏️, Cultivador murim)");

// 6) Trava anti-empilhamento + sintético + sintético bloqueado
const synthSave: SaveData = {
  ...save,
  discovered: [...save.discovered, "g:carvalho-sagrado", "g:tempestade-no-mar"],
  generated: {
    ...save.generated,
    "g:carvalho-sagrado": { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
    "g:tempestade-no-mar": { name: "Tempestade no Mar", emoji: "⛈️", cat: "mar" },
  },
};
assert.equal(combine(synthSave, "g:carvalho-sagrado", "g:tempestade-no-mar").noMatch, true);
assert.equal(isCleanOrganicName("Portal de Portal de Rei Portal de Mega Madeira"), false);
assert.equal(isCleanOrganicName("Rei da Noite"), true);
assert.equal(isCleanOrganicName("Megazord"), true);
console.log("PASS 6: Trava anti-empilhamento OK");

// 7) Dica Inteligente — Geral, Brasil e Rumo ao Desafio do Dia (BFS exato!)
const daily = getDailyChallenge("2026-12-19");
assert.ok(daily.item.cost >= 4 && daily.item.cost <= 8);
const dailyHint = findSmartHint(freshSave(), "daily", daily.item.id as number);
assert.ok(dailyHint !== null, "Dica do Desafio do Dia deve encontrar um par válido desde os 4 básicos");
assert.equal(dailyHint.hintMode, "daily");
assert.ok(dailyHint.stepsToTarget !== undefined && dailyHint.stepsToTarget >= 1);
const dhRes = combine(freshSave(), dailyHint.a, dailyHint.b);
assert.equal(dhRes.noMatch, false, "Dica do Desafio deve sempre fundir");
assert.equal(dhRes.resultId, dailyHint.result);
console.log(
  `PASS 7a: Dica Desafio do Dia OK -> alvo ${daily.item.emoji} ${daily.item.name} (${dailyHint.stepsToTarget} passos) | 1º passo: ${itemInfo(dhRes.save, dailyHint.a).name} ${dailyHint.directed ? "→" : "+"} ${itemInfo(dhRes.save, dailyHint.b).name} = ${itemInfo(dhRes.save, dailyHint.result).name}`,
);

let simSave = freshSave();
for (let step = 0; step < 10; step++) {
  const mode = step % 3 === 1 ? "brasil" : step % 3 === 2 ? "daily" : "general";
  const hint = findSmartHint(simSave, mode, daily.item.id as number);
  assert.ok(hint !== null, `Dica ${step} (${mode}) deve existir`);
  const testRes = combine(simSave, hint.a, hint.b);
  assert.equal(testRes.noMatch, false, `Dica ${hint.a}->${hint.b} não pode dar noMatch`);
  assert.equal(testRes.resultId, hint.result, "Resultado deve bater com hint.result");
  simSave = testRes.save;
}
console.log("PASS 7b: 10/10 dicas inteligentes (Geral/Brasil/Desafio) fundiram com 100% de precisão!");

// 8) 50 Conquistas e Migração v1/v2 -> v2.3
const achs = computeAchievements(rp2.save);
assert.equal(achs.length, 50);
console.log("PASS 8a: 50 conquistas OK ->", achs.filter((a) => a.unlocked).length, "/ 50 desbloqueadas no teste");

const legacyV1: SaveData = {
  v: 1,
  discovered: [0, 1, 2, 3, 12],
  generated: {},
  cache: {},
  tried: { "0|1": 12 },
  board: [
    { uid: "b0", id: 0, x: 0.24, y: 0.3 },
    { uid: "b1", id: 1, x: 0.76, y: 0.3 },
  ],
};
const migrated = migrateSave(legacyV1);
assert.equal(migrated.boardCoords, "world");
assert.ok(Array.isArray(migrated.directedDone) && Array.isArray(migrated.mirrorPairs));
assert.ok(migrated.board[0]!.x < 0 && migrated.board[1]!.x > 0);
const legacyParents = knownParents(migrated, 12);
assert.equal(legacyParents.length, 1);
assert.equal(legacyParents[0]!.directed, false);
console.log("PASS 8b: Migração save v1/v2 -> v2.3 OK!");

// 9) Curadoria potente v2.4: noMatch plausíveis eliminados, X+X, novos pares espelho, base limpa e Desafio filtrado
const v24Pairs: [string, string][] = [
  ["Tempestade", "Pântano"],
  ["Coral", "Algas"],
  ["Parede", "Parede"],
  ["Raio", "Areia"],
  ["Amazônia", "Chuva"],
  ["Dragão", "Castelo"],
  ["Qi", "Gelo"],
  ["Rio", "Rio"],
  ["Cidade", "Cidade"],
  ["Humano", "Humano"],
  ["Espada", "Espada"],
  ["Cultivador", "Espada"],
  ["Arroz", "Feijão"],
];
for (const [pa, pb] of v24Pairs) {
  const ai = findCatId(pa);
  const bi = findCatId(pb);
  const res = combine(save, ai, bi);
  assert.equal(res.noMatch, false, `Par v2.4 não pode retornar noMatch: ${pa} + ${pb}`);
}
// Novos pares espelho criativos v2.4
const rAmz1 = combine(save, findCatId("Amazônia"), findCatId("Rio"));
const rAmz2 = combine(rAmz1.save, findCatId("Rio"), findCatId("Amazônia"));
assert.equal(rAmz1.isDirected, true);
assert.equal(rAmz2.isDirected, true);
assert.notEqual(rAmz1.resultId, rAmz2.resultId, "Amazônia ↔ Rio deve ser um Par Espelho!");
assert.equal(rAmz2.isMirrorDiscovery, true);

const rEsp1 = combine(rAmz2.save, findCatId("Espada"), findCatId("Raio"));
const rEsp2 = combine(rEsp1.save, findCatId("Raio"), findCatId("Espada"));
assert.notEqual(rEsp1.resultId, rEsp2.resultId, "Espada ↔ Raio deve ser um Par Espelho!");
assert.equal(rEsp2.isMirrorDiscovery, true);

// Água Fervente + Vento continua sendo noMatch honesto (para E2E Teste 4!)
assert.equal(
  combine(save, findCatId("Água Fervente"), findCatId("Vento")).noMatch,
  true,
  "Água Fervente + Vento deve permanecer noMatch honesto",
);

// Revisão de inglês na base 0..4999 (sem mudar índice!)
assert.equal(itemInfo(save, 4259).name, "Sachê de Chá");
assert.equal(itemInfo(save, 4803).name, "Super Cogumelo");
assert.equal(itemInfo(save, 3504).name, "Jabba the Hutt");

// Desafio do Dia filtrado contra itens pouco inspiradores
const excludeRx = /^Refri\b|\bCítrico$|\bde Lava$|\bPunk\b/i;
for (let d = 1; d <= 30; d++) {
  const key = `2026-12-${String(d).padStart(2, "0")}`;
  const ch = getDailyChallenge(key);
  assert.ok(!excludeRx.test(ch.item.name), `Desafio ${key} não deve sortear item genérico: ${ch.item.name}`);
}
console.log("PASS 9: Curadoria v2.4 OK (13/13 noMatch resolvidos, novos espelhos, base limpa, 30/30 Desafios filtrados!)");

// 10) Novos itens bônus append-only (10000..10002) + Streak & Passos Mínimos do Desafio do Dia
const bbId = findCatId("Buraco Branco");
const mnId = findCatId("Minato Namikaze");
const gkId = findCatId("Goku");
assert.equal(bbId, 10000);
assert.equal(mnId, 10001);
assert.equal(gkId, 10002);

const bn = findCatId("Buraco Negro");
const luz = findCatId("Luz");
const rbb1 = combine(save, bn, luz);
assert.equal(itemInfo(rbb1.save, rbb1.resultId!).name, "Buraco Branco");
const rbb2 = combine(rbb1.save, luz, bn);
assert.equal(itemInfo(rbb2.save, rbb2.resultId!).name, "Horizonte de Eventos");
assert.equal(rbb2.isMirrorDiscovery, true);

const naruto = findCatId("Naruto");
const rmn1 = combine(rbb2.save, naruto, raio);
assert.equal(itemInfo(rmn1.save, rmn1.resultId!).name, "Minato Namikaze");
const rmn2 = combine(rmn1.save, raio, naruto);
assert.equal(itemInfo(rmn2.save, rmn2.resultId!).name, "Rasengan");
assert.equal(rmn2.isMirrorDiscovery, true);

const espaco = findCatId("Espaço");
const rgk1 = combine(rmn2.save, wukong, espaco);
assert.equal(itemInfo(rgk1.save, rgk1.resultId!).name, "Goku");
const rgk2 = combine(rgk1.save, gkId, raio);
assert.equal(itemInfo(rgk2.save, rgk2.resultId!).name, "Super Saiyajin");
const rgk3 = combine(rgk2.save, gkId, findCatId("Qi"));
assert.equal(itemInfo(rgk3.save, rgk3.resultId!).name, "Kamehameha");

const st1 = computeDailyStreak(["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"], "2026-12-20");
assert.equal(st1.current, 4);
assert.equal(st1.best, 4);
const st2 = computeDailyStreak(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-19"], "2026-12-20");
assert.equal(st2.current, 1);
assert.equal(st2.best, 3);
const minSteps = getDailyMinSteps(freshSave(), daily.item.id as number);
assert.ok(minSteps !== null && minSteps >= 1);
console.log(`PASS 10: Bônus append-only (10000 Buraco Branco, 10001 Minato Namikaze, 10002 Goku) + Streak & MinSteps (${minSteps}p) OK!`);

// 11) v2.5: Operador Humano, limpeza de hubs, Céu/Ovo/Muralha, maxBoard persistente e passos exatos do Desafio do Dia
const opPairs: [string, string, string][] = [
  ["Avião", "Humano", "Piloto"],
  ["Comida", "Humano", "Chef"],
  ["Machado", "Humano", "Lenhador"],
  ["Peixe", "Humano", "Pescador"],
  ["Mar", "Humano", "Marinheiro"],
  ["Ferro", "Humano", "Ferreiro"],
  ["Lâmpada", "Humano", "Cientista"],
  ["Fogo", "Humano", "Bombeiro"],
  ["Dragão", "Humano", "Domador"],
  ["Churrasco", "Humano", "Gaúcho"],
  ["Amazônia", "Humano", "Bandeirante"],
  ["Boitatá", "Humano", "Curupira"],
  ["Minato Namikaze", "Humano", "Naruto"],
  ["Dragon Ball Z", "Humano", "Goku"],
  // Limpeza de hubs bizarros
  ["Peixe", "Espada", "Peixe-Espada"],
  ["Árvore", "Churrasco", "Fogueira"],
  ["Dragon Ball Z", "Fogo", "Super Saiyajin"],
  // Novos operadores & X+X
  ["Céu Limpo", "Fogo", "Sol"],
  ["Lente", "Céu Limpo", "Telescópio"],
  ["Fogo", "Ovo de Dragão", "Dragão"],
  ["Muralha", "Muralha", "Castelo"],
  ["Castelo", "Castelo", "Fortaleza"],
  ["Poeira", "Brasa", "Cinza"],
];
for (const [pa, pb, expected] of opPairs) {
  const ai = findCatId(pa);
  const bi = findCatId(pb);
  const res = combine(freshSave(), ai, bi);
  assert.equal(res.noMatch, false, `v2.5 operador não pode dar noMatch: ${pa} + ${pb}`);
  const got = itemInfo(res.save, res.resultId!).name;
  assert.equal(got, expected, `v2.5 esperado ${pa} + ${pb} = ${expected}, recebeu ${got}`);
}

// Mesa Lotada (board-15) persiste após limpar a área quando maxBoard >= 15
const peakSave: SaveData = { ...freshSave(), board: [], maxBoard: 15 };
const peakAch = computeAchievements(peakSave).find((a) => a.id === "board-15")!;
assert.equal(peakAch.unlocked, true, "Mesa Lotada deve permanecer desbloqueada quando maxBoard >= 15");

// Desafio do Dia: cada fusão sugerida reduz EXATAMENTE -1 passo
let dSave = freshSave();
const dTarget = daily.item.id as number;
let prevSteps = getDailyMinSteps(dSave, dTarget);
assert.ok(prevSteps !== null && prevSteps >= 3, `Desafio deveria ter >=3 passos iniciais, viu ${prevSteps}`);
for (let k = 0; k < 3; k++) {
  const dh = findSmartHint(dSave, "daily", dTarget);
  assert.ok(dh !== null);
  assert.equal(dh.stepsToTarget, prevSteps, "Banner e modal devem reportar exatamente o mesmo número de passos");
  dSave = combine(dSave, dh.a, dh.b).save;
  const nextSteps = getDailyMinSteps(dSave, dTarget)!;
  assert.ok(nextSteps <= prevSteps! - 1, `Passo ${k + 1} deveria reduzir de ${prevSteps} para <= ${prevSteps! - 1}, viu ${nextSteps}`);
  prevSteps = nextSteps;
}
console.log(`PASS 11: v2.5 Operadores (${opPairs.length}/${opPairs.length}), maxBoard persistente & Desafio -1 passo/fusão OK!`);

// 12) v2.6: 47 novos itens append-only (10003..10049 -> 10.050), Brasa≠Lava e 4 operadores Humanos espelho!
assert.equal(itemInfo(save, 81).emoji, "☄️", "Brasa (81) deve ter emoji distinto de Lava (🌋)");
assert.notEqual(itemInfo(save, 81).emoji, itemInfo(save, 6).emoji);
assert.equal(findCatId("Buraco Branco"), 10000);
assert.equal(findCatId("Minato Namikaze"), 10001);
assert.equal(findCatId("Goku"), 10002);
assert.equal(findCatId("Super Saiyajin 2"), 10003);
assert.equal(findCatId("Super Saiyajin 3"), 10004);
assert.equal(findCatId("Super Saiyajin 4"), 10005);
assert.equal(findCatId("Instinto Superior"), 10008);
assert.equal(findCatId("Gogeta"), 10014);
assert.equal(findCatId("Vegito"), 10015);
assert.equal(findCatId("Sung Jin-Woo"), 10029);
assert.equal(findCatId("Steve"), 10030);
assert.equal(findCatId("ChatGPT"), 10040);

// Par espelho Goku ↔ Vegeta (Gogeta / Vegito)
const rgv1 = combine(save, findCatId("Goku"), findCatId("Vegeta"));
const rgv2 = combine(rgv1.save, findCatId("Vegeta"), findCatId("Goku"));
assert.equal(itemInfo(rgv1.save, rgv1.resultId!).name, "Gogeta");
assert.equal(itemInfo(rgv2.save, rgv2.resultId!).name, "Vegito");
assert.equal(rgv2.isMirrorDiscovery, true);

// 4 pares espelho de operadores Humanos pedidos pelo Matheus
const mirrorOps: [string, string, string, string][] = [
  ["Humano", "Tesouro", "Caçador de Tesouros", "Rico"],
  ["Humano", "Céu Limpo", "Sonhador", "Astrônomo"],
  ["Humano", "Tempo", "Viajante do Tempo", "Ancião"],
  ["Amor", "Humano", "Casal", "Romance"],
];
for (const [a, b, resAB, resBA] of mirrorOps) {
  const ia = findCatId(a);
  const ib = findCatId(b);
  const r1 = combine(freshSave(), ia, ib);
  const r2 = combine(r1.save, ib, ia);
  assert.equal(itemInfo(r1.save, r1.resultId!).name, resAB, `${a} → ${b} deveria dar ${resAB}`);
  assert.equal(itemInfo(r2.save, r2.resultId!).name, resBA, `${b} → ${a} deveria dar ${resBA}`);
  assert.equal(r2.isMirrorDiscovery, true);
}

// Cadeia Super Saiyajin -> 2 -> 3 -> 4 (Macaco / Lua)
const s1 = combine(freshSave(), findCatId("Super Saiyajin"), findCatId("Raio"));
assert.equal(itemInfo(s1.save, s1.resultId!).name, "Super Saiyajin 2");
const s2 = combine(s1.save, s1.resultId!, findCatId("Raio"));
assert.equal(itemInfo(s2.save, s2.resultId!).name, "Super Saiyajin 3");
const s3 = combine(s2.save, s2.resultId!, findCatId("Macaco"));
assert.equal(itemInfo(s3.save, s3.resultId!).name, "Super Saiyajin 4");
console.log("PASS 12: v2.6 (10.050 itens append-only, SSJ→2→3→4, Goku↔Vegeta, 4 operadores espelho & Brasa☄️) OK!");

console.log("\nTODOS OS TESTES DA V2.6 PASSARAM COM SUCESSO!");
