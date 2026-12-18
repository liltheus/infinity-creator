// Testes automatizados do motor de fusões orgânicas e compatibilidade v1 -> v2.
// Created by Mlos
import assert from "node:assert/strict";
import { ITEMS } from "../src/catalog.ts";
import {
  combine,
  computeAchievements,
  findSmartHint,
  freshSave,
  getDailyChallenge,
  itemInfo,
  migrateSave,
  type SaveData,
} from "../src/game.ts";
import { isCleanOrganicName, normStr } from "../src/organic.ts";

function findCatId(name: string): number {
  const n = normStr(name);
  const idx = ITEMS.findIndex((r) => normStr(r[0]) === n);
  assert.ok(idx >= 0, `Item esperado no catálogo não encontrado: ${name}`);
  return idx;
}

let save = freshSave();

// 1) Receita do catálogo intacta: Água + Fogo -> Vapor
const agua = findCatId("Água");
const fogo = findCatId("Fogo");
const r1 = combine(save, agua, fogo);
assert.equal(r1.noMatch, false);
assert.equal(r1.fromCatalog, true);
assert.equal(itemInfo(r1.save, r1.resultId!).name, "Vapor");
save = r1.save;
console.log("PASS 1: Água + Fogo ->", itemInfo(save, r1.resultId!).name);

// 2) Zeus + Oceano -> orgânico / ponte pro catálogo (Poseidon ou tempestade marinha, NUNCA "Oceano de Zeus")
const zeus = findCatId("Zeus");
const oceano = findCatId("Oceano");
const r2 = combine(save, zeus, oceano);
assert.equal(r2.noMatch, false, "Zeus + Oceano deve ter fusão orgânica");
const r2Name = itemInfo(r2.save, r2.resultId!).name;
assert.ok(!normStr(r2Name).includes("de zeus"), `Não pode virar '${r2Name}'`);
assert.ok(isCleanOrganicName(r2Name), `Nome deve ser limpo: ${r2Name}`);
console.log("PASS 2: Zeus + Oceano ->", itemInfo(r2.save, r2.resultId!).emoji, r2Name, `(fromCatalog=${r2.fromCatalog})`);

// 3) Zeus + Madeira -> orgânico (Carvalho / Árvore Atingida por Raio / Carvalho Sagrado, NUNCA "Madeira de Zeus")
const madeira = findCatId("Madeira");
const r3 = combine(r2.save, zeus, madeira);
assert.equal(r3.noMatch, false, "Zeus + Madeira deve ter fusão orgânica");
const r3Name = itemInfo(r3.save, r3.resultId!).name;
assert.ok(!normStr(r3Name).includes("de zeus"), `Não pode virar '${r3Name}'`);
console.log("PASS 3: Zeus + Madeira ->", itemInfo(r3.save, r3.resultId!).emoji, r3Name, `(fromCatalog=${r3.fromCatalog})`);

// 4) Zeus + Fogo -> orgânico (Prometeu / Fogo Sagrado, NUNCA "Fogo de Zeus")
const r4 = combine(r3.save, zeus, fogo);
assert.equal(r4.noMatch, false, "Zeus + Fogo deve ter fusão orgânica");
const r4Name = itemInfo(r4.save, r4.resultId!).name;
assert.ok(!normStr(r4Name).includes("de zeus"), `Não pode virar '${r4Name}'`);
console.log("PASS 4: Zeus + Fogo ->", itemInfo(r4.save, r4.resultId!).emoji, r4Name, `(fromCatalog=${r4.fromCatalog})`);

// 5) Zeus + Montanha -> Olimpo (ponte pro catálogo)
const montanha = findCatId("Montanha");
const r5 = combine(r4.save, zeus, montanha);
assert.equal(r5.noMatch, false);
console.log("PASS 5: Zeus + Montanha ->", itemInfo(r5.save, r5.resultId!).emoji, itemInfo(r5.save, r5.resultId!).name);

// 6) Trava anti-empilhamento: sintético + sintético NÃO funde
const synthSave: SaveData = {
  ...r5.save,
  discovered: [...r5.save.discovered, "g:carvalho-sagrado", "g:tempestade-no-mar"],
  generated: {
    ...r5.save.generated,
    "g:carvalho-sagrado": { name: "Carvalho Sagrado", emoji: "🌳", cat: "sobrenatural" },
    "g:tempestade-no-mar": { name: "Tempestade no Mar", emoji: "⛈️", cat: "mar" },
  },
};
const r6 = combine(synthSave, "g:carvalho-sagrado", "g:tempestade-no-mar");
assert.equal(r6.noMatch, true, "Sintético + sintético deve ser bloqueado");
console.log("PASS 6: Sintético + Sintético bloqueado (noMatch=true)");

// 7) Validador anti-lixo: bloqueia Frankenstein mas permite prefixos legítimos (Rei da Noite, Portal, Megazord)
assert.equal(isCleanOrganicName("Portal de Portal de Rei Portal de Mega Madeira"), false);
assert.equal(isCleanOrganicName("Mega Rei"), false);
assert.equal(isCleanOrganicName("Portal de Mega Nuvem"), false);
assert.equal(isCleanOrganicName("Fogo Fogo"), false);
assert.equal(isCleanOrganicName("Tempestade no Mar"), true);
assert.equal(isCleanOrganicName("Árvore Atingida por Raio"), true);
assert.equal(isCleanOrganicName("Rei da Noite"), true);
assert.equal(isCleanOrganicName("Portal"), true);
assert.equal(isCleanOrganicName("Megazord"), true);
console.log("PASS 7: Validador anti-empilhamento + prefixos canônicos aprovado");

// 8) Correções v2.1 do playtest da Wang Zijin:
// 8a) Emojis corrigidos (Cinza 🌫️, Vapor ♨️, Amazônia 🌳)
const cinza = findCatId("Cinza");
const vapor = findCatId("Vapor");
const amazonia = findCatId("Amazônia");
assert.equal(itemInfo(save, cinza).emoji, "🌫️", "Cinza deve usar 🌫️ em vez de 🌋");
assert.equal(itemInfo(save, vapor).emoji, "♨️", "Vapor deve usar ♨️ em vez de 💨");
assert.equal(itemInfo(save, amazonia).emoji, "🌳", "Amazônia deve usar 🌳 em vez de 📦");
console.log("PASS 8a: Emojis v2.1 OK (Cinza🌫️, Vapor♨️, Amazônia🌳)");

// 8b) Pedra + Árvore -> Machado; Machado + Árvore -> Madeira
const pedra = findCatId("Pedra");
const arvore = findCatId("Árvore");
const rMachado = combine(save, pedra, arvore);
assert.equal(itemInfo(rMachado.save, rMachado.resultId!).name, "Machado");
const rMadeira = combine(rMachado.save, rMachado.resultId!, arvore);
assert.equal(itemInfo(rMadeira.save, rMadeira.resultId!).name, "Madeira");
console.log("PASS 8b: Pedra+Árvore -> Machado -> +Árvore -> Madeira OK");

// 8c) Bug crítico pairKey: Montanha(7)+Parede(249) -> Fortaleza & Vapor(12)+Vento(2) -> Nuvem
const parede = findCatId("Parede");
const vento = findCatId("Vento");
const rFortaleza = combine(save, montanha, parede);
assert.equal(rFortaleza.noMatch, false);
assert.equal(rFortaleza.fromCatalog, true);
assert.equal(itemInfo(rFortaleza.save, rFortaleza.resultId!).name, "Fortaleza");
const rNuvem = combine(save, vapor, vento);
assert.equal(rNuvem.noMatch, false);
assert.equal(rNuvem.fromCatalog, true);
assert.equal(itemInfo(rNuvem.save, rNuvem.resultId!).name, "Nuvem");
console.log("PASS 8c: pairKey numérico OK (Montanha+Parede=Fortaleza, Vapor+Vento=Nuvem)");

// 8d) Acúmulo natural X + X (Rocha+Rocha -> Montanha, Nuvem+Nuvem -> Tempestade)
const rocha = findCatId("Rocha");
const nuvem = findCatId("Nuvem");
const rMont = combine(save, rocha, rocha);
assert.equal(itemInfo(rMont.save, rMont.resultId!).name, "Montanha");
const rTemp = combine(save, nuvem, nuvem);
assert.equal(itemInfo(rTemp.save, rTemp.resultId!).name, "Tempestade");
console.log("PASS 8d: Acúmulo X+X OK (Rocha+Rocha=Montanha, Nuvem+Nuvem=Tempestade)");

// 8e) Rotas temáticas: Nárnia, Rei da Noite, Megazord, Portal
const leao = findCatId("Leão");
const bruxa = findCatId("Bruxa");
const rNarnia = combine(save, leao, bruxa);
assert.equal(itemInfo(rNarnia.save, rNarnia.resultId!).name, "Nárnia");
// Rota acessível v2.2: Madeira + Casa -> Guarda-Roupa -> + Neve -> Nárnia
const casa = findCatId("Casa");
const neve = findCatId("Neve");
const rGuarda = combine(save, madeira, casa);
assert.equal(rGuarda.noMatch, false);
assert.equal(itemInfo(rGuarda.save, rGuarda.resultId!).name, "Guarda-Roupa");
const rNarniaGuarda = combine(rGuarda.save, rGuarda.resultId!, neve);
assert.equal(rNarniaGuarda.noMatch, false);
assert.equal(itemInfo(rNarniaGuarda.save, rNarniaGuarda.resultId!).name, "Nárnia");
const rei = findCatId("Rei");
const gelo = findCatId("Gelo");
const rReiNoite = combine(save, rei, gelo);
assert.equal(itemInfo(rReiNoite.save, rReiNoite.resultId!).name, "Rei da Noite");
const robo = findCatId("Robô");
const dino = findCatId("Dinossauro");
const rMegazord = combine(save, robo, dino);
assert.equal(itemInfo(rMegazord.save, rMegazord.resultId!).name, "Megazord");
const jogo = findCatId("Jogo");
const planeta = findCatId("Planeta");
const rPortal = combine(save, jogo, planeta);
assert.equal(rPortal.noMatch, false);
assert.equal(itemInfo(rPortal.save, rPortal.resultId!).name, "Portal");
console.log("PASS 8e: Rotas especiais OK (Nárnia via Leão & via Casa+Madeira->Guarda-Roupa, Rei da Noite, Megazord, Portal)");

// 9) Dica inteligente (inclusive Brasil fallback + 2-passos) GARANTIDA: toda dica sugerida precisa fundir!
const brHintStart = findSmartHint(freshSave(), true);
assert.ok(brHintStart !== null);
assert.equal(brHintStart.brasilMode, "fallback", "Com apenas os 4 básicos (cost 1), Brasil (cost >= 5) cai em fallback explícito");

const midSave: SaveData = {
  ...freshSave(),
  discovered: [...freshSave().discovered, findCatId("Floresta"), findCatId("Sol")],
};
const brHintTwo = findSmartHint(midSave, true);
assert.ok(brHintTwo !== null);
assert.equal(brHintTwo.brasilMode, "two-step", "Com Floresta + Sol, Priorizar Brasil deve achar rota em 2 passos");
const brStep1 = combine(midSave, brHintTwo.a, brHintTwo.b);
assert.equal(brStep1.noMatch, false);
const brHintDirect = findSmartHint(brStep1.save, true);
assert.ok(brHintDirect !== null && brHintDirect.brasilMode === "direct", "Após o 1º passo, dica Brasil direta deve aparecer!");
const brStep2 = combine(brStep1.save, brHintDirect.a, brHintDirect.b);
assert.equal(brStep2.noMatch, false);
assert.equal(brStep2.resultId !== null && itemInfo(brStep2.save, brStep2.resultId).cat, "brasil");

let simSave = freshSave();
for (let step = 0; step < 10; step++) {
  const preferBr = step % 2 === 1;
  const hint = findSmartHint(simSave, preferBr);
  assert.ok(hint !== null, `Dica ${step} deve existir`);
  const testRes = combine(simSave, hint.a, hint.b);
  assert.equal(testRes.noMatch, false, `Dica ${hint.a}+${hint.b} não pode dar noMatch!`);
  assert.equal(testRes.resultId, hint.result, "Resultado da fusão deve bater com hint.result");
  simSave = testRes.save;
}
console.log("PASS 9: Dica Brasil 2-passos + 10/10 dicas inteligentes fundiram com 100% de precisão!");

// 10) Desafio Diário, Conquistas e Migração de Save v1
const daily = getDailyChallenge("2026-12-18");
assert.ok(daily.item.cost >= 4 && daily.item.cost <= 8);
console.log("PASS 10a: Desafio Diário 2026-12-18 ->", daily.item.emoji, daily.item.name, `(cost=${daily.item.cost})`);

const achs = computeAchievements(r5.save);
assert.ok(achs.length >= 8);
console.log("PASS 10b: Conquistas ->", achs.filter((a) => a.unlocked).length, "/", achs.length, "desbloqueadas");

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
assert.ok(migrated.board[0]!.x < 0 && migrated.board[1]!.x > 0, "Coordenadas 0..1 devem migrar para mundo");
console.log("PASS 10c: Migração save v1 -> v2 OK:", migrated.board);

console.log("\nTODOS OS TESTES DA V2.1 PASSARAM COM SUCESSO!");
