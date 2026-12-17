// Testes antecipatórios (A109, 17/12/2026): metamórfico, golden e
// combinatorial sobre a analítica da dengue.
import assert from "node:assert/strict";
import test from "node:test";
import { agregar, filtrar, incidencia100k, nivelAlerta } from "../src/analytics.mjs";
import { gerarSerieExemplo } from "../src/data.mjs";

test("metamórfico: agregar é invariante à ordem das linhas", () => {
  const linhas = gerarSerieExemplo();
  const invertidas = [...linhas].reverse();
  assert.equal(agregar(invertidas).casos, agregar(linhas).casos);
  assert.equal(agregar(invertidas).municipios, agregar(linhas).municipios);
});

test("metamórfico: filtrar por UF nunca aumenta o recorte", () => {
  const linhas = gerarSerieExemplo();
  for (const uf of ["MG", "SP", "RJ", "XX"]) {
    assert.ok(filtrar(linhas, { uf }).length <= linhas.length);
  }
  assert.equal(filtrar(linhas, { busca: "xyzzy-inexistente" }).length, 0);
});

test("golden: incidência e nível de alerta conhecidos", () => {
  assert.equal(incidencia100k(50, 100000), 50);
  assert.equal(nivelAlerta(0).rotulo, nivelAlerta(1).rotulo);
  assert.notEqual(nivelAlerta(10000).rotulo, nivelAlerta(0).rotulo);
});

test("combinatorial: anos x buscas produzem recortes válidos", () => {
  const linhas = gerarSerieExemplo();
  for (const ano of ["todos", 2024, 2025, 2026]) {
    for (const busca of ["", "belo", "xyzzy"]) {
      const recorte = filtrar(linhas, { ano, busca });
      assert.ok(Array.isArray(recorte));
      assert.ok(agregar(recorte).casos >= 0);
    }
  }
});
