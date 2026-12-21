// Profundidade (auditoria frente 4/4): fronteiras exatas de alerta,
// exportação anti-fórmula, projeção/backtest, parser CSV e série de
// exemplo — comportamentos que a suíte original só tocava de passagem.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  agregar,
  backtest,
  celulaCsv,
  filtrar,
  formatarDecimal,
  formatarNumero,
  gerarCsv,
  gerarJson,
  incidencia100k,
  mediana,
  nivelAlerta,
  projetarAno,
  rankingMunicipios,
  serieMensal,
  validarContexto,
  variacaoAnoAnterior,
} from "../src/analytics.mjs";
import { parseCsvDengue } from "../src/pipeline.mjs";
import { gerarSerieExemplo, MUNICIPIOS_EXEMPLO } from "../src/data.mjs";

const linha = (municipio, uf, ano, mes, casos, populacao = 100000) => ({
  municipio, uf, ano, mes, casos, populacao, origem: "exemplo",
});

test("nivelAlerta: fronteiras exatas das faixas", () => {
  assert.equal(nivelAlerta(0).rotulo, "baixo");
  assert.equal(nivelAlerta(99.99).rotulo, "baixo");
  assert.equal(nivelAlerta(100).rotulo, "moderado");
  assert.equal(nivelAlerta(299.99).rotulo, "moderado");
  assert.equal(nivelAlerta(300).rotulo, "alto");
  assert.equal(nivelAlerta(599.99).rotulo, "alto");
  assert.equal(nivelAlerta(600).rotulo, "muito alto");
  for (const invalido of [-1, NaN, Infinity, null, undefined, "300"]) {
    assert.equal(nivelAlerta(invalido).rotulo, "sem dado", String(invalido));
  }
});

test("incidência: zero casos é 0, não null; tipos errados são null", () => {
  assert.equal(incidencia100k(0, 100000), 0);
  assert.equal(incidencia100k("10", 100000), null);
  assert.equal(incidencia100k(10, "100000"), null);
  assert.equal(incidencia100k(-5, 100000), null);
});

test("formatação: casas, negativos e inválidos", () => {
  assert.equal(formatarNumero(1234567), "1.234.567");
  assert.equal(formatarNumero(-1234), "-1.234");
  assert.equal(formatarNumero("1234"), "—");
  assert.equal(formatarDecimal(1.234, 2), "1,23");
  assert.equal(formatarDecimal(2, 0), "2");
  assert.equal(formatarDecimal(-0.5, 1), "-0,5");
  assert.equal(formatarDecimal(NaN), "—");
});

test("celulaCsv neutraliza fórmula, tab/CR e aspas", () => {
  for (const valor of ["=2+5", "+2+5", "-2+5", "@SUM(A1)", "\t=2+5", "\r=2+5"]) {
    assert.ok(celulaCsv(valor).startsWith("\"'"), valor);
  }
  assert.equal(celulaCsv('a"b'), '"a""b"');
  assert.equal(celulaCsv(null), '""');
  assert.equal(celulaCsv(undefined), '""');
  assert.equal(celulaCsv(42), '"42"');
  assert.equal(celulaCsv("São Paulo"), '"São Paulo"');
});

test("gerarCsv: cabeçalho, incidência pt-BR e linhas nulas", () => {
  const csv = gerarCsv([linha("A", "MG", 2026, 3, 50, 100000), null]);
  const linhas = csv.trimEnd().split("\n");
  assert.equal(linhas[0], "municipio;uf;ano;mes;casos;populacao;incidencia_100k;origem");
  assert.equal(linhas[1], '"A";"MG";2026;3;50;100000;50,00;"exemplo"');
  assert.equal(linhas[2], '"";"";;;;;;""');
  assert.equal(gerarCsv([]).trimEnd().split("\n").length, 1);
  assert.equal(gerarCsv(null).trimEnd().split("\n").length, 1);
  assert.ok(csv.endsWith("\n"));
});

test("gerarJson: não-array vira lista vazia, array é fiel", () => {
  assert.equal(gerarJson(null), "[]");
  assert.equal(gerarJson("x"), "[]");
  assert.deepEqual(JSON.parse(gerarJson([{ a: 1 }])), [{ a: 1 }]);
});

test("validarContexto reprova duplicado, http, sem data e valor inválido", () => {
  const base = {
    id: "x", valor: 1, periodo: "2026",
    fonte: { url: "https://exemplo.gov.br", verificadoEm: "13/12/2026" },
  };
  assert.deepEqual(validarContexto([base]), []);
  assert.ok(validarContexto([base, { ...base }]).length >= 1);
  assert.ok(validarContexto([{ ...base, fonte: { ...base.fonte, url: "http://x.gov.br" } }]).length >= 1);
  assert.ok(validarContexto([{ ...base, fonte: { url: "https://x.gov.br" } }]).length >= 1);
  assert.ok(validarContexto([{ ...base, valor: NaN }]).length >= 1);
  assert.ok(validarContexto([{ ...base, periodo: "" }]).length >= 1);
  assert.ok(validarContexto([null]).length >= 1);
  assert.deepEqual(validarContexto(null), []);
});

test("filtrar combina eixos e aceita ano como texto", () => {
  const linhas = [
    linha("Belo Horizonte", "MG", 2026, 1, 10),
    linha("Belo Horizonte", "MG", 2025, 1, 10),
    linha("Contagem", "MG", 2026, 1, 10),
    linha("São Paulo", "SP", 2026, 1, 10),
  ];
  assert.equal(filtrar(linhas, { uf: "MG", ano: "2026" }).length, 2);
  assert.equal(filtrar(linhas, { municipio: "Contagem" }).length, 1);
  assert.equal(filtrar(linhas, { busca: "  sao " }).length, 1);
  assert.equal(filtrar(linhas, { busca: "inexistente" }).length, 0);
  assert.equal(filtrar(linhas).length, 4);
  assert.equal(filtrar(null, { uf: "MG" }).length, 0);
});

test("agregar: vazio, população máxima e mesmo nome em UFs distintas", () => {
  assert.deepEqual(agregar([]), { casos: 0, populacao: 0, municipios: 0, incidencia100k: null });
  const r = agregar([
    linha("Santa Rosa", "RS", 2026, 1, 10, 50000),
    linha("Santa Rosa", "RS", 2026, 2, 10, 60000),
    linha("Santa Rosa", "GO", 2026, 1, 5, 30000),
    { municipio: "Quebrado", uf: "MG", casos: NaN, populacao: 1000 },
    null,
  ]);
  assert.equal(r.casos, 25);
  assert.equal(r.populacao, 90000);
  assert.equal(r.municipios, 2);
});

test("serieMensal ignora linhas inválidas e ordena entre anos", () => {
  const serie = serieMensal([
    linha("A", "MG", 2026, 1, 5),
    linha("A", "MG", 2025, 12, 7),
    linha("B", "MG", 2026, 1, 3),
    { ano: 2026.5, mes: 1, casos: 100 },
    { ano: 2026, mes: 2, casos: NaN },
    null,
  ]);
  assert.deepEqual(serie, [
    { periodo: "2025-12", casos: 7 },
    { periodo: "2026-01", casos: 8 },
  ]);
  assert.deepEqual(serieMensal(null), []);
});

test("ranking sem população vai para o fim com incidência null", () => {
  const ranking = rankingMunicipios([
    linha("SemPop", "MG", 2026, 1, 999999, 0),
    linha("ComPop", "MG", 2026, 1, 10, 100000),
  ]);
  assert.equal(ranking[0].municipio, "ComPop");
  assert.equal(ranking[1].incidencia100k, null);
  assert.equal(ranking[1].populacao, null);
  assert.equal(ranking[1].variacaoAnoAnteriorPct, null);
});

test("variação ano anterior: anterior zero/ausente é null, queda é negativa", () => {
  const todas = [linha("A", "MG", 2025, 1, 100), linha("A", "MG", 2025, 2, 100)];
  assert.equal(variacaoAnoAnterior(todas, { municipio: "A", uf: "MG", ano: 2026, casos: 100 }), -50);
  assert.equal(variacaoAnoAnterior(todas, { municipio: "A", uf: "MG", ano: 2025, casos: 100 }), null);
  assert.equal(variacaoAnoAnterior(todas, { municipio: "B", uf: "MG", ano: 2026, casos: 100 }), null);
  assert.equal(variacaoAnoAnterior(null, { municipio: "A", uf: "MG", ano: 2026, casos: 100 }), null);
  assert.equal(variacaoAnoAnterior(todas, { municipio: "A", uf: "MG", ano: 2026.5, casos: 100 }), null);
});

test("mediana filtra não-finitos e não muta a entrada", () => {
  const entrada = [5, 1, NaN, 3, Infinity, "9"];
  assert.equal(mediana(entrada), 3);
  assert.deepEqual(entrada, [5, 1, NaN, 3, Infinity, "9"]);
  assert.equal(mediana(null), null);
  assert.equal(mediana([NaN]), null);
});

function anosCompletos(totaisPorAno) {
  const linhas = [];
  for (const [ano, mensal] of Object.entries(totaisPorAno)) {
    for (let mes = 1; mes <= 12; mes += 1) {
      linhas.push(linha("A", "MG", Number(ano), mes, mensal));
    }
  }
  return linhas;
}

test("projeção: tendência tem piso 0,5 e intervalo nunca negativo", () => {
  const linhas = anosCompletos({ 2023: 100, 2024: 100, 2025: 1 });
  const p = projetarAno(linhas, 2026);
  assert.equal(p.tendencia, 0.5);
  assert.ok(p.meses.every((m) => m.inferior >= 0 && m.inferior <= m.projecao && m.projecao <= m.superior));
  assert.equal(p.total, p.meses.reduce((s, m) => s + m.projecao, 0));
});

test("projeção recusa ano-alvo sem histórico anterior e total zero", () => {
  const linhas = anosCompletos({ 2025: 10, 2026: 10 });
  assert.equal(projetarAno(linhas, 2025), null);
  assert.equal(projetarAno(anosCompletos({ 2023: 0, 2024: 0 }), 2025), null);
  assert.equal(projetarAno(null, 2027), null);
  // Ano incompleto (11 meses) não conta como histórico.
  const incompleto = anosCompletos({ 2023: 10 }).concat(
    Array.from({ length: 11 }, (_, i) => linha("A", "MG", 2024, i + 1, 10)),
  );
  assert.equal(projetarAno(incompleto, 2025), null);
});

test("backtest sem projeção ou realizado zero é null", () => {
  const linhas = anosCompletos({ 2023: 10, 2024: 10 });
  assert.equal(backtest(linhas, 2024), null);
  assert.equal(backtest(linhas.concat(anosCompletos({ 2025: 0 })), 2025), null);
  const bt = backtest(linhas.concat(anosCompletos({ 2025: 10 })), 2025);
  assert.equal(bt.realizado, 120);
  assert.equal(bt.erroPct, 0);
  assert.equal(bt.dentroDoIntervalo, true);
});

// ------------------------------------------------------------- pipeline

const CAB = "municipio;uf;ano;mes;casos;populacao";

test("parser aceita BOM, CRLF, cabeçalho com acento/caixa e UF minúscula", () => {
  const texto = "﻿Município;UF;Ano;Mês;Casos;População\r\nBelo Horizonte;mg;2026;3;10;2310000\r\n";
  const r = parseCsvDengue(texto);
  assert.equal(r.erro, null);
  assert.equal(r.linhas.length, 1);
  assert.equal(r.linhas[0].uf, "MG");
  assert.equal(r.linhas[0].origem, "importado");
});

test("parser: origem customizada é carimbada em cada linha", () => {
  const r = parseCsvDengue(`${CAB}\nA;MG;2026;1;1;1000`, "infodengue");
  assert.equal(r.linhas[0].origem, "infodengue");
});

test("parser rejeita fronteiras: ano, mês, casos, população, município", () => {
  const casos = [
    "A;MG;1999;1;1;1000", "A;MG;2101;1;1;1000",
    "A;MG;2026;0;1;1000", "A;MG;2026;13;1;1000",
    "A;MG;2026;1;-1;1000", "A;MG;2026;1;10000001;1000",
    "A;MG;2026;1;1;0", "A;MG;2026;1;1;300000001",
    `${"x".repeat(121)};MG;2026;1;1;1000`,
    "A;XX;2026;1;1;1000", "A;MG;2026;1;+5;1000",
    "A;MG;2026;1;1.2345;1000", "A;MG;2026;1;1e3;1000",
  ];
  for (const linhaCsv of casos) {
    const r = parseCsvDengue(`${CAB}\n${linhaCsv}`);
    assert.equal(r.linhas.length, 0, linhaCsv);
    assert.equal(r.rejeitadas.length, 1, linhaCsv);
  }
  // Fronteiras válidas exatas entram.
  const ok = parseCsvDengue(`${CAB}\nA;MG;2000;12;10000000;300000000`);
  assert.equal(ok.linhas.length, 1);
  // AUD-06 21/12/2026: ano futuro não entra como realizado; a
  // fronteira válida é o ano corrente.
  const ok2 = parseCsvDengue(`${CAB}\n${"x".repeat(120)};MG;${new Date().getFullYear()};1;0;1`);
  assert.equal(ok2.linhas.length, 1);
});

test("parser: duplicata ignora acento e caixa do município", () => {
  const r = parseCsvDengue(`${CAB}\nSão Paulo;SP;2026;1;1;1000\nsao paulo;SP;2026;1;2;1000`);
  assert.equal(r.linhas.length, 1);
  assert.equal(r.rejeitadas[0].motivo, "linha duplicada");
});

test("parser: aspas escapadas e separador dentro de aspas", () => {
  const r = parseCsvDengue(`${CAB}\n"Santa; Rosa ""do Sul""";RS;2026;1;1;1000`);
  assert.equal(r.linhas.length, 1);
  assert.equal(r.linhas[0].municipio, 'Santa; Rosa "do Sul"');
});

test("parser: entrada não-texto e só espaços são erro estrutural", () => {
  for (const entrada of [null, undefined, 42, {}, "   \n  "]) {
    const r = parseCsvDengue(entrada);
    assert.ok(r.erro, String(entrada));
    assert.equal(r.linhas.length, 0);
  }
});

test("série de exemplo: contagem, cobertura e determinismo", () => {
  const serie = gerarSerieExemplo();
  // 12 municípios × (2023–2025 completos + 2026 até outubro).
  assert.equal(serie.length, MUNICIPIOS_EXEMPLO.length * (36 + 10));
  assert.ok(serie.every((l) => l.origem === "exemplo"));
  assert.ok(serie.every((l) => Number.isInteger(l.casos) && l.casos >= 0));
  assert.ok(serie.filter((l) => l.ano === 2026).every((l) => l.mes <= 10));
  assert.deepEqual(gerarSerieExemplo(), serie);
  const chaves = new Set(serie.map((l) => `${l.municipio}|${l.ano}|${l.mes}`));
  assert.equal(chaves.size, serie.length);
});
