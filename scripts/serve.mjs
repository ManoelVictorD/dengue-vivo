// Servidor estático mínimo para o console-check (A39) — sem dependência.
// Uso: node scripts/serve.mjs [porta] — serve o diretório do projeto em
// 127.0.0.1, com Content-Type correto e sem logar nada no console do navegador.
// Auditoria 13/12 (A52): prefixo com separador (irmão "dengue-vivo-x"
// não passa), só GET/HEAD, Host localhost, headers de segurança,
// timeout, e nada de .github/tests/scripts/dotfiles.
import { createReadStream, existsSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(join(new URL(".", import.meta.url).pathname, ".."));
const port = Number(process.argv[2] ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
const BLOCKED_DIRS = new Set([".github", "tests", "scripts", "node_modules"]);

const server = createServer((req, res) => {
  try {
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("x-frame-options", "DENY");
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader("cache-control", "no-store");
    const host = String(req.headers.host ?? "").toLowerCase().split(":")[0];
    if (host !== "127.0.0.1" && host !== "localhost") {
      res.writeHead(403); res.end("forbidden"); return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405); res.end("method not allowed"); return;
    }
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, "");
    const parts = rel.split(sep);
    if (parts.some((p) => p.startsWith(".") || BLOCKED_DIRS.has(p))) {
      res.writeHead(404); res.end("not found"); return;
    }
    let path = resolve(join(root, rel));
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(400); res.end("bad request"); return;
    }
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, "index.html");
    if (!existsSync(path) || !TYPES[extname(path)]) {
      res.writeHead(404); res.end("not found"); return;
    }
    const real = realpathSync(path);
    if (!real.startsWith(root + sep)) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(path)] });
    if (req.method === "HEAD") { res.end(); return; }
    createReadStream(path).pipe(res);
  } catch {
    res.writeHead(500); res.end("error");
  }
});
server.timeout = 30_000;
server.headersTimeout = 10_000;

server.listen(port, "127.0.0.1", () => {
  console.log(`servindo ${root} em http://127.0.0.1:${port}/`);
});
