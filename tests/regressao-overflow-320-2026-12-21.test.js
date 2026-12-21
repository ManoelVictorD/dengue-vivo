/**
 * Regressão 2026-12-21 (AUD-02/A149): em 320px a página estourava 55px
 * pelo <code> longo do formato CSV sem quebra (a tabela já rolava no
 * contêiner). Código quebra e a caixa da tabela fica contida.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("code longo quebra em vez de estourar a página", () => {
  assert.match(css, /code \{[^}]*overflow-wrap: anywhere/);
});

test("tabela rola só no contêiner focável e nomeado", () => {
  assert.match(css, /\.tabela-wrap \{ overflow-x: auto; max-width: 100%; min-width: 0; \}/);
  assert.match(html, /class="tabela-wrap" tabindex="0" role="region" aria-label="Tabela rolável"/);
});

test("CLS: aviso e KPIs de contexto pré-renderizados, skeleton fora do fluxo", () => {
  assert.match(html, /id="aviso-origem" role="note">Dataset de EXEMPLO/);
  assert.match(html, /id="contexto-kpis"><article class="kpi"><p class="kpi-valor">489,1 mil/);
  assert.match(html, /id="contexto-fonte">Conferir na fonte:/);
  assert.match(css, /\.estado-carregando \{\n {2}\/\* Overlay fixo[^}]*position: fixed; inset: 0;/);
});
