// Frescor de dados (onda 5, 16/12/2026): contexto com fonte/período;
// o teto obriga revisar a fonte em vez de exibir dado velho como atual.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const MAX_IDADE_DIAS = 365;
const COLETADO_EM = "2026-12-16";

test("frescor: contexto dentro do teto e com fonte/período", () => {
  const itens = JSON.parse(readFileSync(new URL("../data/contexto-nacional.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(itens) && itens.length > 0);
  for (const item of itens) {
    assert.ok(item.fonte && item.periodo, `item sem fonte/período: ${item.id}`);
    assert.ok(item.fonte.url && item.fonte.verificadoEm, `item sem url/verificadoEm: ${item.id}`);
  }
  const idade = (Date.now() - Date.parse(COLETADO_EM)) / 86400000;
  assert.ok(idade <= MAX_IDADE_DIAS, `dados com ${Math.floor(idade)} dias (teto ${MAX_IDADE_DIAS}): revisar a fonte`);
});
