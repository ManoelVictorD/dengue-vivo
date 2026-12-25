import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agregar, backtest, celulaCsv, filtrar, formatarDecimal, formatarNumero,
  gerarCsv, incidencia100k, mediana, nivelAlerta, normalizarTexto,
  projetarAno, rankingMunicipios, serieMensal, validarContexto,
  variacaoAnoAnterior,
} from "../src/analytics.mjs";
import { CONTEXTO_NACIONAL, gerarSerieExemplo } from "../src/data.mjs";

const serie = gerarSerieExemplo();

test("incidência por 100 mil calcula certo", () => {
  assert.equal(incidencia100k(500, 100000), 500);
  assert.equal(incidencia100k(0, 100000), 0);
});

test("incidência rejeita população inválida sem NaN", () => {
  assert.equal(incidencia100k(10, 0), null);
  assert.equal(incidencia100k(10, -5), null);
  assert.equal(incidencia100k(NaN, 100), null);
  assert.equal(incidencia100k(-1, 100), null);
});

test("formatação pt-BR e valores inválidos", () => {
  assert.equal(formatarNumero(1234567), "1.234.567");
  assert.equal(formatarNumero(NaN), "-");
  assert.equal(formatarDecimal(1234.56), "1.234,6");
  assert.equal(formatarDecimal(Infinity), "-");
});

test("normalizarTexto remove acento e caixa", () => {
  assert.equal(normalizarTexto("São Paulo"), "sao paulo");
  assert.equal(normalizarTexto(null), "");
});

test("filtro por UF", () => {
  const mg = filtrar(serie, { uf: "MG" });
  assert.ok(mg.length > 0 && mg.every((l) => l.uf === "MG"));
});

test("filtro por município e ano", () => {
  const bh2026 = filtrar(serie, { municipio: "Belo Horizonte", ano: "2026" });
  assert.equal(bh2026.length, 10); // jan–out no exemplo
});

test("busca ignora acento", () => {
  const achados = filtrar(serie, { busca: "sao paulo" });
  assert.ok(achados.length > 0 && achados.every((l) => l.municipio === "São Paulo"));
});

test("filtro tolera entrada não-array e linhas nulas", () => {
  assert.deepEqual(filtrar(null), []);
  assert.deepEqual(filtrar([null, 42, "x"]), []);
});

test("agregar soma casos e conta população uma vez por município", () => {
  const linhas = [
    { municipio: "A", uf: "MG", ano: 2026, mes: 1, casos: 100, populacao: 100000 },
    { municipio: "A", uf: "MG", ano: 2026, mes: 2, casos: 50, populacao: 100000 },
    { municipio: "B", uf: "SP", ano: 2026, mes: 1, casos: 300, populacao: 200000 },
  ];
  const r = agregar(linhas);
  assert.equal(r.casos, 450);
  assert.equal(r.populacao, 300000);
  assert.equal(r.municipios, 2);
  assert.equal(r.incidencia100k, 150);
});

test("serieMensal soma e ordena", () => {
  const s = serieMensal([
    { ano: 2026, mes: 2, casos: 5 }, { ano: 2026, mes: 1, casos: 3 },
    { ano: 2026, mes: 1, casos: 4 },
  ]);
  assert.deepEqual(s, [
    { periodo: "2026-01", casos: 7 },
    { periodo: "2026-02", casos: 5 },
  ]);
});

test("ranking ordena por incidência, não por casos brutos", () => {
  const linhas = [
    { municipio: "Grande", uf: "SP", ano: 2026, mes: 1, casos: 1000, populacao: 1000000 },
    { municipio: "Pequena", uf: "MG", ano: 2026, mes: 1, casos: 500, populacao: 100000 },
  ];
  const r = rankingMunicipios(linhas);
  assert.equal(r[0].municipio, "Pequena");
  assert.equal(r[0].incidencia100k, 500);
});

test("variação vs. ano anterior", () => {
  const todas = [
    { municipio: "A", uf: "MG", ano: 2025, mes: 1, casos: 100, populacao: 1000 },
    { municipio: "A", uf: "MG", ano: 2026, mes: 1, casos: 150, populacao: 1000 },
  ];
  assert.equal(variacaoAnoAnterior(todas, { municipio: "A", uf: "MG", ano: 2026, casos: 150 }), 50);
  assert.equal(variacaoAnoAnterior(todas, { municipio: "A", uf: "MG", ano: 2025, casos: 100 }), null);
});

test("mediana ímpar, par e vazia", () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([1, 2, 3, 4]), 2.5);
  assert.equal(mediana([]), null);
  assert.equal(mediana([NaN, "x"]), null);
});

test("projeção 2027 usa anos completos e intervalo ordenado", () => {
  const p = projetarAno(serie, 2027);
  assert.ok(p);
  assert.deepEqual(p.anosHistoricos, [2023, 2024, 2025]); // 2026 parcial fora
  assert.equal(p.meses.length, 12);
  assert.ok(p.totalInferior <= p.total && p.total <= p.totalSuperior);
  for (const m of p.meses) assert.ok(m.inferior <= m.projecao && m.projecao <= m.superior);
});

test("tendência da projeção é limitada a [0,5; 1,5]", () => {
  const linhas = [];
  for (const [ano, casosMes] of [[2023, 100], [2024, 100], [2025, 10000]]) {
    for (let mes = 1; mes <= 12; mes += 1) {
      linhas.push({ municipio: "A", uf: "MG", ano, mes, casos: casosMes, populacao: 100000 });
    }
  }
  const p = projetarAno(linhas, 2026);
  assert.equal(p.tendencia, 1.5);
  assert.ok(p.tendenciaBruta > 1.5);
});

test("projeção sem 2 anos completos retorna null (não chuta)", () => {
  const linhas = [];
  for (let mes = 1; mes <= 12; mes += 1) {
    linhas.push({ municipio: "A", uf: "MG", ano: 2025, mes, casos: 10, populacao: 1000 });
  }
  assert.equal(projetarAno(linhas, 2027), null);
  assert.equal(projetarAno([], 2027), null);
  assert.equal(projetarAno(null, 2027), null);
});

test("backtest mede erro contra realizado", () => {
  const bt = backtest(serie, 2025);
  assert.ok(bt);
  assert.ok(bt.realizado > 0 && bt.projetado > 0);
  assert.ok(Number.isFinite(bt.erroPct));
  assert.equal(typeof bt.dentroDoIntervalo, "boolean");
});

test("nível de alerta por faixas", () => {
  assert.equal(nivelAlerta(50).classe, "baixo");
  assert.equal(nivelAlerta(150).classe, "moderado");
  assert.equal(nivelAlerta(400).classe, "alto");
  assert.equal(nivelAlerta(900).classe, "muito-alto");
  assert.equal(nivelAlerta(null).classe, "sem-dado");
});

test("CSV escapa fórmula e aspas", () => {
  assert.equal(celulaCsv("=cmd|calc"), `"'=cmd|calc"`);
  assert.equal(celulaCsv(`a"b`), `"a""b"`);
  const csv = gerarCsv([{ municipio: "=2+2", uf: "MG", ano: 2026, mes: 1, casos: 1, populacao: 1000, origem: "exemplo" }]);
  assert.ok(csv.includes(`"'=2+2"`));
});

test("contexto nacional válido: fonte https, período e data", () => {
  assert.deepEqual(validarContexto(CONTEXTO_NACIONAL), []);
});

test("validação reprova número sem fonte", () => {
  const problemas = validarContexto([
    { id: "x", valor: 1, periodo: "2026", fonte: { url: "http://inseguro", verificadoEm: "" } },
  ]);
  assert.ok(problemas.length >= 2);
});

test("auditoria 13/12: ranking multi-ano anualiza e variação é ano a ano", () => {
  const linhas = [];
  for (const ano of [2023, 2024, 2025, 2026]) {
    linhas.push({ municipio: "A", uf: "MG", ano, mes: 1, casos: 100, populacao: 100000 });
  }
  const [m] = rankingMunicipios(linhas, linhas);
  assert.equal(m.incidencia100k, 100); // média anual, não 400
  assert.equal(m.variacaoAnoAnteriorPct, 0); // 2026 vs 2025, não +300%
});

test("auditoria 13/12: ranking usa população máxima, não a da 1ª linha", () => {
  const linhas = [
    { municipio: "A", uf: "MG", ano: 2026, mes: 1, casos: 100, populacao: 5000 },
    { municipio: "A", uf: "MG", ano: 2026, mes: 2, casos: 100, populacao: 1000000 },
  ];
  const [m] = rankingMunicipios(linhas, linhas);
  assert.equal(m.incidencia100k, 20);
});

// --- Auditoria 14/12 (bloco B): celulaCsv e projetarAno em escala ---
test("celulaCsv neutraliza fórmula com espaço ou pipe inicial", () => {
  assert.equal(celulaCsv(" =2+5"), "\"' =2+5\"");
  assert.equal(celulaCsv("|calc"), "\"'|calc\"");
  assert.equal(celulaCsv("\t@SUM(A1)"), "\"'\t@SUM(A1)\"");
  assert.equal(celulaCsv("São Paulo"), "\"São Paulo\"");
});

test("projetarAno com 267 mil linhas (Brasil inteiro) completa rápido", () => {
  const linhas = [];
  for (let m = 0; m < 5570; m++) {
    for (let ano = 2023; ano <= 2026; ano++) {
      for (let mes = 1; mes <= 12; mes++) {
        linhas.push({ municipio: `M${m}`, uf: "MG", ano, mes, casos: (m + mes) % 50, populacao: 10000 });
      }
    }
  }
  assert.equal(linhas.length, 267360);
  const inicio = Date.now();
  const projecao = projetarAno(linhas, 2027);
  assert.ok(projecao);
  assert.deepEqual(projecao.anosHistoricos, [2023, 2024, 2025, 2026]);
  assert.ok(Date.now() - inicio < 5000, "projeção em uma passada");
});
