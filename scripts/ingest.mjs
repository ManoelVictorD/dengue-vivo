// ingest.mjs — pipeline da fonte real fora do navegador.
// Uso: node scripts/ingest.mjs caminho/para/dengue.csv [saida.json]
// Valida o CSV agregado (InfoDengue/SINAN, formato em
// src/pipeline.mjs), reporta linhas rejeitadas e grava o JSON limpo.
// Nenhuma requisição de rede: a coleta na fonte é passo documentado
// em docs/pipeline.md, com fonte e data registrados por quem coleta.
import { closeSync, fstatSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { parseCsvDengue } from "../src/pipeline.mjs";

const [entrada, saida = "data/importado.json"] = process.argv.slice(2);
if (!entrada) {
  console.error("Uso: node scripts/ingest.mjs caminho/para/dengue.csv [saida.json]");
  process.exit(2);
}
// Teto verificado no MESMO descritor que é lido (auditoria integral
// frente 2, CodeQL js/file-system-race): stat por caminho + leitura por
// caminho abria janela para trocar o arquivo entre a checagem e a leitura
// (TOCTOU). Abrir uma vez, fstat no fd e ler do fd fecha a janela.
const fd = openSync(entrada, "r");
let conteudo;
try {
  if (fstatSync(fd).size > 20_000_000) {
    console.error("Ingestão recusada: arquivo acima do teto de 20 MB.");
    process.exit(1);
  }
  conteudo = readFileSync(fd, "utf8");
} finally {
  closeSync(fd);
}
const { linhas, rejeitadas, erro } = parseCsvDengue(conteudo, "importado");
if (erro || linhas.length === 0) {
  console.error(`Ingestão recusada: ${erro ?? "nenhuma linha válida"}`);
  process.exit(1);
}
writeFileSync(saida, JSON.stringify(linhas, null, 2) + "\n", "utf8");
console.log(`${linhas.length} linhas válidas gravadas em ${saida}; ${rejeitadas.length} rejeitadas.`);
for (const r of rejeitadas.slice(0, 20)) console.log(`  linha ${r.numero}: ${r.motivo}`);
