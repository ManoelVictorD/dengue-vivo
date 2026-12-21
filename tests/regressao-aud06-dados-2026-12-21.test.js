// Regressão 2026-12-21 (AUD-03/AUD-06, varredura semanal): ano futuro
// entrava como realizado, casos acima da população gerava incidência
// impossível, caractere de controle no município contaminava a
// exportação e campo numérico adulterado saía cru no CSV (fórmula).
// Alvos de toque do sumário/select/checklist abaixo do mínimo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gerarCsv } from "../src/analytics.mjs";
import { parseCsvDengue } from "../src/pipeline.mjs";

const H = "municipio;uf;ano;mes;casos;populacao\n";
const anoFuturo = new Date().getFullYear() + 5;

test("ano futuro não entra como realizado", () => {
  const r = parseCsvDengue(`${H}Belo Horizonte;MG;${anoFuturo};3;100;1000000`);
  assert.equal(r.linhas.length, 0);
  assert.match(r.rejeitadas[0].motivo, /ano inválido/);
});
test("casos acima da população é rejeitado e contado", () => {
  const r = parseCsvDengue(`${H}Belo Horizonte;MG;2026;3;2000000;1000000`);
  assert.equal(r.linhas.length, 0);
  assert.match(r.rejeitadas[0].motivo, /acima da população/);
});
test("caractere de controle no município é rejeitado", () => {
  const r = parseCsvDengue(`${H}Belo\u0007Horizonte;MG;2026;3;100;1000000`);
  assert.equal(r.linhas.length, 0);
});
test("exportação neutraliza fórmula também em campo numérico", () => {
  const csv = gerarCsv([{ municipio: "BH", uf: "MG", ano: "=2+5", mes: 3, casos: "@SUM(A1)", populacao: 1000, origem: "x" }]);
  assert.ok(!csv.includes(";=2+5"), csv);
  assert.ok(!csv.includes(";@SUM"), csv);
});
test("alvos de toque mínimos no CSS (AUD-03)", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.sumario a \{[^}]*min-height: 44px/);
  assert.match(css, /select, input\[type="search"\][^{]*\{[^}]*min-height: 44px/);
  assert.match(css, /\.barra-linha \{[^}]*min-height: 44px/);
  assert.match(css, /\.checklist input \{[^}]*width: 24px; height: 24px/);
});
