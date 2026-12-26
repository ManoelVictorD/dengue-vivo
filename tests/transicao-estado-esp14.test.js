import { test } from "node:test";
import assert from "node:assert/strict";
import { nivelAlerta } from "../src/analytics.mjs";

// ESP-14 (ISTQB 4.2.4): o nível de alerta como máquina de estados da
// incidência por 100 mil habitantes. Estados: sem dado, baixo, moderado,
// alto e muito alto. Cobertura: 8 de 8 transições do modelo (subir os
// três degraus, descer os três, entrar em sem dado por valor inválido e
// sair de sem dado para um nível válido), sempre pelos limiares reais
// de 100, 300 e 600.
test("sobe de baixo até muito alto cruzando cada limiar", () => {
  const caminho = [40, 100, 299, 300, 599, 600, 1500].map(
    (incidencia) => nivelAlerta(incidencia).classe,
  );
  assert.deepEqual(caminho, [
    "baixo",
    "moderado",
    "moderado",
    "alto",
    "alto",
    "muito-alto",
    "muito-alto",
  ]);
});

test("desce de muito alto até baixo sem ficar preso no nível anterior", () => {
  const caminho = [900, 450, 150, 20].map(
    (incidencia) => nivelAlerta(incidencia).classe,
  );
  assert.deepEqual(caminho, ["muito-alto", "alto", "moderado", "baixo"]);
});

test("incidência inválida cai em sem dado e valor válido sai dele", () => {
  for (const invalida of [Number.NaN, -1, Number.POSITIVE_INFINITY, undefined]) {
    assert.equal(nivelAlerta(invalida).classe, "sem-dado");
  }
  assert.equal(nivelAlerta(0).classe, "baixo");
  assert.equal(nivelAlerta(0).rotulo, "baixo");
});
