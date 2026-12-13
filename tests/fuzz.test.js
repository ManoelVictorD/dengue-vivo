import { test } from "node:test";
import assert from "node:assert/strict";
import { filtrar, gerarCsv, projetarAno } from "../src/analytics.mjs";
import { parseCsvDengue } from "../src/pipeline.mjs";
import { gerarSerieExemplo } from "../src/data.mjs";

// Fuzz determinístico (semente fixa): entradas hostis de CSV e de
// busca nunca podem quebrar o parser nem produzir linha inválida.
function rng(semente) {
  let h = semente >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967295;
  };
}

const HOSTIS = [
  "<script>alert(1)</script>", "{{7*7}}", "${7*7}", "=cmd|calc", "+2+2",
  "@SUM(1+1)", "-2+2", "'; DROP TABLE dengue; --", "../../etc/passwd",
  "\0\0\0", "🦟".repeat(50), "a".repeat(10000), "MG", "2026", "-1",
  "1e400", "NaN", "Infinity", "null", "undefined", '"aspas"', "a;b;c",
  "2026-13-45", "  ", "\t=formula", "００７",
];

test("fuzz CSV: 2000 linhas hostis nunca quebram nem vazam linha inválida", () => {
  const aleatorio = rng(42);
  const linhas = ["municipio;uf;ano;mes;casos;populacao"];
  for (let i = 0; i < 2000; i += 1) {
    const campo = () => HOSTIS[Math.floor(aleatorio() * HOSTIS.length)].replaceAll("\n", " ");
    linhas.push([campo(), campo(), campo(), campo(), campo(), campo()].join(";"));
  }
  const { linhas: aceitas, rejeitadas, erro } = parseCsvDengue(linhas.join("\n"));
  assert.equal(erro, null);
  assert.equal(aceitas.length + rejeitadas.length, 2000);
  for (const l of aceitas) {
    assert.ok(l.casos >= 0 && l.populacao > 0 && l.mes >= 1 && l.mes <= 12);
    assert.match(l.uf, /^[A-Z]{2}$/);
  }
});

test("fuzz busca: termo hostil filtra sem exceção", () => {
  const serie = gerarSerieExemplo();
  for (const termo of HOSTIS) {
    const r = filtrar(serie, { busca: termo });
    assert.ok(Array.isArray(r));
  }
});

test("fuzz exportação: CSV gerado nunca começa célula com fórmula crua", () => {
  const linhas = HOSTIS.map((h, i) => ({
    municipio: h, uf: "MG", ano: 2026, mes: 1, casos: i, populacao: 1000, origem: h,
  }));
  const csv = gerarCsv(linhas);
  for (const linha of csv.split("\n").slice(1)) {
    assert.ok(!/^"[=+\-@]/.test(linha), linha);
  }
});

test("fuzz projeção: dados absurdos retornam null ou projeção finita", () => {
  const aleatorio = rng(7);
  for (let rodada = 0; rodada < 200; rodada += 1) {
    const linhas = [];
    for (let i = 0; i < 60; i += 1) {
      linhas.push({
        municipio: "A", uf: "MG",
        ano: 2020 + Math.floor(aleatorio() * 8),
        mes: 1 + Math.floor(aleatorio() * 14),
        casos: Math.floor(aleatorio() * 1e9) - 100,
        populacao: 1000,
      });
    }
    const p = projetarAno(linhas, 2027);
    if (p !== null) {
      assert.ok(Number.isFinite(p.total) && p.total >= 0);
      assert.ok(p.tendencia >= 0.5 && p.tendencia <= 1.5);
    }
  }
});

test("CSV gigante acima do teto é recusado sem processar", () => {
  const gigante = "municipio;uf;ano;mes;casos;populacao\n" + "A;MG;2026;1;1;1000\n".repeat(400001);
  const { erro, linhas } = parseCsvDengue(gigante);
  assert.ok(erro);
  assert.equal(linhas.length, 0);
});
