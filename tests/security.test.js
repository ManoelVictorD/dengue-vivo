import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (p) => readFileSync(join(raiz, p), "utf8");

test("index.html tem CSP estrita via meta, sem frame-ancestors (A7/A39)", () => {
  const html = ler("index.html");
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /default-src 'self'/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /connect-src 'none'/);
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)?.[1] ?? "";
  assert.ok(!csp.includes("frame-ancestors"), "frame-ancestors na meta gera mensagem no console");
});

test("nenhum script ou estilo inline (CSP não precisa de unsafe-inline)", () => {
  const html = ler("index.html");
  assert.ok(!/<script(?![^>]*src=)/.test(html), "script inline encontrado");
  assert.ok(!/\sstyle=/.test(html), "style inline encontrado");
  assert.ok(!html.includes("unsafe-inline"));
  assert.ok(!html.includes("unsafe-eval"));
});

test("app.mjs não usa innerHTML/eval/document.write com dado", () => {
  const app = ler("src/app.mjs");
  assert.ok(!app.includes(".innerHTML"));
  assert.ok(!/\beval\s*\(/.test(app));
  assert.ok(!app.includes("document.write"));
  assert.ok(app.includes("textContent"));
});

test("nenhuma URL http:// (só https) no código e nos dados (A6)", () => {
  for (const p of ["index.html", "styles.css", "src/app.mjs", "src/data.mjs", "src/analytics.mjs", "src/pipeline.mjs"]) {
    const conteudo = ler(p);
    const achados = conteudo.match(/http:\/\/(?!127\.0\.0\.1|localhost|www\.w3\.org)/g) ?? [];
    assert.equal(achados.length, 0, `${p} tem URL http://`);
  }
});

test("nenhum recurso externo: sem CDN, sem fonte externa, sem fetch", () => {
  const html = ler("index.html");
  assert.ok(!/src="https?:/.test(html));
  assert.ok(!/href="https?:\/\/[^"]*\.css/.test(html));
  const app = ler("src/app.mjs");
  assert.ok(!app.includes("fetch("));
  assert.ok(!app.includes("XMLHttpRequest"));
});

test("links externos abrem com rel noopener noreferrer", () => {
  const app = ler("src/app.mjs");
  assert.match(app, /rel = "noopener noreferrer"/);
  const html = ler("index.html");
  for (const m of html.matchAll(/<a [^>]*href="https:[^"]*"[^>]*>/g)) {
    assert.ok(!m[0].includes('target="_blank"') || m[0].includes("noopener"), m[0]);
  }
});

test("workflows: toda Action fixada por SHA de 40 hex (A17)", () => {
  const dir = join(raiz, ".github", "workflows");
  for (const nome of readdirSync(dir).filter((n) => n.endsWith(".yml"))) {
    const yml = readFileSync(join(dir, nome), "utf8");
    for (const m of yml.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)) {
      assert.match(m[1], /@[0-9a-f]{40}$/, `${nome}: ${m[1]} sem SHA`);
    }
    assert.ok(!yml.includes("pull_request_target"), `${nome} usa pull_request_target`);
    assert.ok(yml.includes("persist-credentials: false") || nome === "uptime.yml", nome);
  }
});

test("trava A51 presente no CI e .gitleaks.toml com useDefault", () => {
  assert.match(ler(".gitleaks.toml"), /\[extend\][\s\S]*useDefault = true/);
  assert.match(ler(".github/workflows/ci.yml"), /Trava A51/);
});

test("security.txt existe com contato e validade (A50)", () => {
  const txt = ler(".well-known/security.txt");
  assert.match(txt, /Contact: https:\/\//);
  assert.match(txt, /Expires: 20\d\d-/);
});

test("terminologia da casa: nada de 'IA' sozinha como conceito; Cybersecurity em inglês", () => {
  const textos = ["index.html", "README.md"].map(ler).join("\n");
  assert.ok(!/\bIA\b(?! Aplicada)/.test(textos.replace(/IA Aplicada/g, "")), "IA sozinha encontrada");
  assert.ok(textos.includes("Cybersecurity"));
});

test("rótulo de exemplo presente em tela e README (nunca exemplo como fato)", () => {
  assert.match(ler("index.html"), /exemplo/i);
  assert.match(ler("README.md"), /dataset de exemplo/i);
  assert.match(ler("src/data.mjs"), /ROTULO_EXEMPLO/);
});
