// Teste E2E de UI com playwright-core (Chrome/Edge local) para o ∞ Infinity Creator ∞ v2.3.
// Valida: carga inicial, micro-badge A → B, fusão direcional + Par Espelho,
// bounce no noMatch (Fix #1 anti-empilhamento), zoom/pan + reset, Dica do Desafio e 50 Conquistas.
// Created by Mlos
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";

const URL = process.env.PREVIEW_URL ?? "http://127.0.0.1:4173/";

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

const executablePath = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
assert.ok(executablePath, "Nenhum navegador Chrome/Edge encontrado para rodar E2E.");

async function dragChipTo(page, sourceLocator, targetLocator, options = {}) {
  const srcBox = await sourceLocator.boundingBox();
  const dstBox = await targetLocator.boundingBox();
  assert.ok(srcBox && dstBox, "Chip de origem ou destino sem boundingBox.");

  const sx = srcBox.x + srcBox.width / 2;
  const sy = srcBox.y + srcBox.height / 2;
  const tx = dstBox.x + dstBox.width / 2;
  const ty = dstBox.y + dstBox.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(tx, ty, { steps: 12 });
  if (options.beforeDrop) {
    await options.beforeDrop();
  }
  await page.mouse.up();
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu-sandbox"],
});

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  await page.goto(URL, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector('main[aria-label="Área de combinação"]');

  const board = page.locator('main[aria-label="Área de combinação"]');
  const boardChip = (label) => board.locator(`button[aria-label="${label}"]`).first();
  const collectionBtn = (name) =>
    page.locator('section[aria-label="Coleção de itens descobertos"] button').filter({ hasText: name }).first();

  // ---- TESTE 1: Carga inicial ----
  const headerText = await page.locator("header").innerText();
  assert.ok(headerText.includes("4 / 10.003"), `Header deveria mostrar 4 / 10.003, mostrou: ${headerText}`);
  assert.ok(headerText.includes("0/50"), `Header deveria mostrar 0/50, mostrou: ${headerText}`);
  for (const lbl of ["💧 Água", "🔥 Fogo", "🌬️ Vento", "🌍 Terra"]) {
    assert.equal(await boardChip(lbl).isVisible(), true, `Chip inicial '${lbl}' deveria estar visível`);
  }
  console.log("E2E PASS 1: Carga inicial (4 / 10.003, 0/50, 4 chips básicos)");

  // ---- TESTE 2 & 3: Micro-badge A → B + Fusão direcional + Par Espelho ----
  let sawBadge = false;
  await dragChipTo(page, boardChip("💧 Água"), boardChip("🔥 Fogo"), {
    beforeDrop: async () => {
      await page.waitForTimeout(120);
      sawBadge = await board.getByText("💧 → 🔥").isVisible();
    },
  });
  assert.equal(sawBadge, true, "Micro-badge direcional '💧 → 🔥' deve aparecer durante o hover de arraste!");
  await page.waitForTimeout(250);
  const hAfter1 = await page.locator("header").innerText();
  assert.ok(hAfter1.includes("5 / 10.003"), `Após Água→Fogo=Vapor, esperado 5 / 10.003, viu: ${hAfter1}`);
  console.log("E2E PASS 2: Micro-badge '💧 → 🔥' visível & Água → Fogo = Vapor (5 / 10.003)");

  // Recoloca Água e Fogo da coleção (clique simples coloca no canvas com repulsão)
  await collectionBtn("Água").click();
  await page.waitForTimeout(100);
  await collectionBtn("Fogo").click();
  await page.waitForTimeout(150);

  // Clica no fundo vazio para limpar seleção antes do próximo arraste
  const bBox = await board.boundingBox();
  assert.ok(bBox);
  await page.mouse.click(bBox.x + 80, bBox.y + 80);
  await page.waitForTimeout(100);

  // Aguarda o timer da conquista Primeira Faísca (900ms) do merge 1 passar antes do Par Espelho
  await page.waitForTimeout(1000);

  // Arrasta Fogo SOBRE Água -> Água Fervente (Par Espelho!)
  await dragChipTo(page, boardChip("🔥 Fogo"), boardChip("💧 Água"));
  await page.waitForTimeout(200);
  const hAfter2 = await page.locator("header").innerText();
  assert.ok(hAfter2.includes("6 / 10.003"), `Após Fogo→Água=Água Fervente, esperado 6 / 10.003, viu: ${hAfter2}`);
  const toast2 = await page.locator('[role="status"]').innerText();
  assert.ok(toast2.includes("Par Espelho"), `Esperado toast de Par Espelho, viu: ${toast2}`);
  console.log(`E2E PASS 3: Fusão direcional espelho OK (${toast2})`);

  // ---- TESTE 4: Bounce no noMatch (Fix #1 anti-empilhamento!) ----
  await page.mouse.click(bBox.x + 80, bBox.y + 80);
  await page.waitForTimeout(100);

  const fervente = boardChip("♨️ Água Fervente");
  const vento = boardChip("🌬️ Vento");
  await dragChipTo(page, fervente, vento);
  await page.waitForTimeout(250);

  const toastNoMatch = await page.locator('[role="status"]').innerText();
  assert.ok(toastNoMatch.includes("Não reagiram"), `Esperado toast 'Não reagiram', viu: ${toastNoMatch}`);

  const fBoxAfter = await fervente.boundingBox();
  const vBoxAfter = await vento.boundingBox();
  assert.ok(fBoxAfter && vBoxAfter, "Chips devem permanecer visíveis após noMatch");
  const distCenters = Math.hypot(
    fBoxAfter.x + fBoxAfter.width / 2 - (vBoxAfter.x + vBoxAfter.width / 2),
    fBoxAfter.y + fBoxAfter.height / 2 - (vBoxAfter.y + vBoxAfter.height / 2),
  );
  assert.ok(distCenters > 75, `Chips ficaram empilhados após noMatch! Distância = ${distCenters.toFixed(1)}px`);
  console.log(`E2E PASS 4: Bounce noMatch OK (distância final = ${distCenters.toFixed(1)}px > 75px)`);

  // ---- TESTE 5: Zoom/Pan & Reset ----
  await page.mouse.move(bBox.x + 120, bBox.y + 180);
  await page.mouse.wheel(0, -240);
  await page.waitForTimeout(200);
  const zoomBtn = board.locator('button[title="Resetar câmera e zoom"]');
  assert.equal(await zoomBtn.isVisible(), true, "Botão de zoom deve aparecer após roda do mouse");
  const zoomTxt = await zoomBtn.innerText();
  assert.ok(zoomTxt !== "100%" && zoomTxt.includes("%"), `Zoom esperado diferente de 100%, viu: ${zoomTxt}`);

  await page.mouse.dblclick(bBox.x + 80, bBox.y + 180);
  await page.waitForTimeout(250);
  assert.equal(await zoomBtn.isVisible(), false, "Após duplo clique no fundo, zoom deve voltar a 100%");
  console.log(`E2E PASS 5: Zoom (${zoomTxt}) & duplo clique reset -> 100% OK`);

  // ---- TESTE 6: Dica do Desafio do Dia + 50 Conquistas em 6 abas ----
  await page.locator('button[aria-label="Dica para o desafio do dia"]').click();
  await page.waitForSelector('[role="dialog"][aria-label="Dica inteligente"]');
  const hintDialog = page.locator('[role="dialog"][aria-label="Dica inteligente"]');
  const dailyTabSelected = await hintDialog.getByRole("tab", { name: /Desafio/i }).getAttribute("aria-selected");
  assert.equal(dailyTabSelected, "true", "Modal deve abrir direto na aba Desafio");
  const hintText = await hintDialog.innerText();
  assert.ok(/passos?/i.test(hintText), `Dica do desafio deve exibir passos restantes, viu: ${hintText}`);
  await hintDialog.locator('button[aria-label="Fechar dica"]').click();
  await page.waitForTimeout(150);

  await page.locator('button[aria-label="Abrir conquistas"]').click();
  await page.waitForSelector('[role="dialog"][aria-label="Conquistas"]');
  const achDialog = page.locator('[role="dialog"][aria-label="Conquistas"]');
  const achTitle = await achDialog.locator("h2").innerText();
  assert.ok(/Conquistas \(\d+\/50\)/.test(achTitle), `Título deveria mostrar /50, viu: ${achTitle}`);
  await achDialog.getByRole("button", { name: /Murim/i }).click();
  await page.waitForTimeout(100);
  const murimCards = await achDialog.locator('text="Primeiro Passo no Murim"').isVisible();
  assert.equal(murimCards, true, "Aba Murim deve filtrar conquistas de Murim");
  assert.equal(await achDialog.getByRole("button", { name: /Em andamento/i }).isVisible(), true);
  assert.equal(await achDialog.getByRole("button", { name: /Desbloqueadas/i }).isVisible(), true);
  await achDialog.locator('button[aria-label="Fechar conquistas"]').click();
  await page.waitForTimeout(150);
  console.log(`E2E PASS 6: Dica do Desafio + ${achTitle} + filtros Em andamento/Desbloqueadas + aba Murim OK`);

  // ---- TESTE 7: Fixes P1/P2 (Última fusão, persistência Revelar 2º item, Abrir coleção sem corte, busca/ordenação) ----
  const lastBtn = board.locator('button[aria-label="Última fusão"]');
  assert.equal(await lastBtn.isVisible(), true, "Pílula 'Última fusão' deve estar visível após fusões");
  await lastBtn.click();
  await page.waitForSelector('[role="dialog"][aria-label^="Detalhes de "]');
  await page.locator('button[aria-label="Fechar detalhes"]').click();
  await page.waitForTimeout(120);

  // Persistência de "Revelar 2º item" ao fechar e reabrir a dica
  await page.locator('button[aria-label="Dica para o desafio do dia"]').click();
  await page.waitForSelector('[role="dialog"][aria-label="Dica inteligente"]');
  await page.locator('[role="dialog"][aria-label="Dica inteligente"]').getByRole("button", { name: /Revelar 2º item/i }).click();
  await page.waitForTimeout(100);
  await page.locator('button[aria-label="Fechar dica"]').click();
  await page.waitForTimeout(100);
  await page.locator('button[aria-label="Dica para o desafio do dia"]').click();
  await page.waitForSelector('[role="dialog"][aria-label="Dica inteligente"]');
  const placeBtn = page.locator('[role="dialog"][aria-label="Dica inteligente"]').getByRole("button", { name: /Colocar os dois na área/i });
  assert.equal(await placeBtn.isVisible(), true, "'Revelar 2º item' deve persistir após fechar e reabrir o modal!");
  await page.locator('button[aria-label="Fechar dica"]').click();
  await page.waitForTimeout(120);

  // Verifica direção de ordenação coerente (Nome -> A → Z = ↑) e placeholder curto
  const searchPh = await page.locator('input[aria-label="Buscar na coleção"]').getAttribute("placeholder");
  assert.equal(searchPh, "Buscar… (Ctrl+F)");
  await page.locator('select[aria-label="Ordenar coleção"]').selectOption("nome");
  await page.waitForTimeout(80);
  const sortTitle = await page.locator('button[aria-label="Inverter direção da ordenação"]').getAttribute("title");
  assert.ok(sortTitle && sortTitle.includes("A → Z"), `Ordenação Nome padrão deve indicar A → Z, viu: ${sortTitle}`);

  // Botão de reabrir coleção recolhida 100% dentro do viewport (sem corte na borda direita!)
  await page.locator('button[aria-label="Recolher coleção"]').click();
  await page.waitForTimeout(150);
  const reopenBtn = page.locator('button[aria-label="Abrir coleção"]');
  const rb = await reopenBtn.boundingBox();
  assert.ok(rb && rb.x >= 0 && rb.x + rb.width <= 1440, `Botão 'Abrir coleção' cortado: ${JSON.stringify(rb)}`);
  await reopenBtn.click();
  await page.waitForTimeout(150);
  assert.equal(await page.locator('button[aria-label="Recolher coleção"]').isVisible(), true);
  console.log(`E2E PASS 7: Última fusão + Revelar persistente + placeholder/ordenação + Abrir coleção (x=${rb.x.toFixed(1)}, w=${rb.width.toFixed(1)}) OK`);

  assert.equal(consoleErrors.length, 0, `Erros de runtime no console: ${consoleErrors.join(" | ")}`);
  console.log("\nTODOS OS 7 TESTES E2E DE UI PASSARAM COM SUCESSO!");
} finally {
  await browser.close();
}
