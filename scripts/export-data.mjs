// export-data.mjs — gera data/serie-exemplo.csv|json e
// data/contexto-nacional.json a partir de src/data.mjs (fonte única).
// Rode após editar os dados: node scripts/export-data.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarCsv, gerarJson, validarContexto } from "../src/analytics.mjs";
import { CONTEXTO_NACIONAL, gerarSerieExemplo } from "../src/data.mjs";

const problemas = validarContexto(CONTEXTO_NACIONAL);
if (problemas.length > 0) {
  console.error("Contexto nacional inválido:\n" + problemas.join("\n"));
  process.exit(1);
}
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(raiz, "data"), { recursive: true });
const serie = gerarSerieExemplo();
writeFileSync(join(raiz, "data", "serie-exemplo.csv"), gerarCsv(serie), "utf8");
writeFileSync(join(raiz, "data", "serie-exemplo.json"), gerarJson(serie) + "\n", "utf8");
writeFileSync(
  join(raiz, "data", "contexto-nacional.json"),
  JSON.stringify(CONTEXTO_NACIONAL, null, 2) + "\n",
  "utf8",
);
console.log("data/serie-exemplo.csv, data/serie-exemplo.json e data/contexto-nacional.json gerados.");
