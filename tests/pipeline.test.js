import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsvDengue } from "../src/pipeline.mjs";
import { CONTEXTO_NACIONAL, FOCOS, MUNICIPIOS_EXEMPLO, gerarSerieExemplo } from "../src/data.mjs";

const CAB = "municipio;uf;ano;mes;casos;populacao";

test("parse aceita CSV válido com ;", () => {
  const { linhas, rejeitadas, erro } = parseCsvDengue(
    `${CAB}\nBelo Horizonte;MG;2026;3;1234;2310000\nSão Paulo;SP;2026;3;5000;11400000\n`,
  );
  assert.equal(erro, null);
  assert.equal(linhas.length, 2);
  assert.equal(rejeitadas.length, 0);
  assert.equal(linhas[0].casos, 1234);
});

test("parse aceita vírgula e campo entre aspas", () => {
  const { linhas, erro } = parseCsvDengue(
    `municipio,uf,ano,mes,casos,populacao\n"Belo Horizonte",MG,2026,3,10,1000\n`,
  );
  assert.equal(erro, null);
  assert.equal(linhas[0].municipio, "Belo Horizonte");
});

test("cabeçalho errado é erro estrutural", () => {
  const { erro, linhas } = parseCsvDengue("a;b;c\n1;2;3\n");
  assert.ok(erro);
  assert.equal(linhas.length, 0);
});

test("arquivo vazio ou só cabeçalho é erro", () => {
  assert.ok(parseCsvDengue("").erro);
  assert.ok(parseCsvDengue(null).erro);
  assert.ok(parseCsvDengue(`${CAB}\n`).erro);
});

test("linha inválida é rejeitada e contada, nunca vira zero", () => {
  const { linhas, rejeitadas } = parseCsvDengue(
    `${CAB}\nBelo Horizonte;MG;2026;13;10;1000\nBelo Horizonte;XX;2026;3;10;1000\nBelo Horizonte;MG;2026;3;-5;1000\nBelo Horizonte;MG;2026;3;10;0\nBelo Horizonte;MG;2026;3;10;1000\n`,
  );
  assert.equal(linhas.length, 1);
  assert.equal(rejeitadas.length, 4);
});

test("duplicata município/ano/mês é rejeitada", () => {
  const { linhas, rejeitadas } = parseCsvDengue(
    `${CAB}\nA;MG;2026;1;10;1000\nA;MG;2026;1;99;1000\n`,
  );
  assert.equal(linhas.length, 1);
  assert.equal(rejeitadas[0].motivo, "linha duplicada");
});

test("número com separador de milhar é aceito", () => {
  const { linhas } = parseCsvDengue(`${CAB}\nA;MG;2026;1;1.234;2.310.000\n`);
  assert.equal(linhas[0].casos, 1234);
  assert.equal(linhas[0].populacao, 2310000);
});

test("série de exemplo é determinística e rotulada", () => {
  const a = gerarSerieExemplo();
  const b = gerarSerieExemplo();
  assert.deepEqual(a, b);
  assert.ok(a.every((l) => l.origem === "exemplo"));
  assert.equal(a.length, MUNICIPIOS_EXEMPLO.length * (12 * 3 + 10));
});

test("série de exemplo: 2024 é o ano de pico do desenho", () => {
  const porAno = {};
  for (const l of gerarSerieExemplo()) porAno[l.ano] = (porAno[l.ano] ?? 0) + l.casos;
  assert.ok(porAno[2024] > porAno[2023] && porAno[2024] > porAno[2025]);
});

test("contexto nacional tem fonte e data em cada número", () => {
  for (const item of CONTEXTO_NACIONAL) {
    assert.ok(item.fonte.url.startsWith("https://"), item.id);
    assert.ok(item.fonte.publicadoEm && item.fonte.verificadoEm, item.id);
    assert.ok(item.periodo, item.id);
  }
});

test("checklist de focos tem ação para cada foco", () => {
  assert.ok(FOCOS.length >= 8);
  for (const foco of FOCOS) assert.ok(foco.titulo && foco.acao.length > 20, foco.id);
});

test("auditoria 13/12: decimal 1.5 não vira 15; milhar pt-BR aceito; tetos", () => {
  const csv = [
    "municipio;uf;ano;mes;casos;populacao",
    "A;MG;2026;1;1.5;100000",
    "B;MG;2026;1;1.234;100000",
    "C;MG;2026;1;99999999;100000",
    "D;MG;2026;1;10;100000;extra",
    "São Paulo;SP;2026;1;10;100000",
    "Sao Paulo;SP;2026;1;10;100000",
  ].join("\n");
  const { linhas, rejeitadas } = parseCsvDengue(csv);
  assert.equal(linhas.length, 2);
  assert.equal(linhas[0].casos, 1234);
  assert.equal(rejeitadas.length, 4);
});
