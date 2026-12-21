// pipeline.mjs — ingestão da fonte real (InfoDengue / SINAN-DATASUS).
//
// Formato de entrada aceito (CSV, separador ; ou ,):
//   municipio;uf;ano;mes;casos;populacao
//   Belo Horizonte;MG;2026;3;1234;2310000
//
// Como obter a fonte real (documentado em docs/pipeline.md):
// - InfoDengue (Fiocruz/FGV): API pública do projeto, casos notificados
//   por município/semana epidemiológica a partir do SINAN, população
//   estimada pelo IBGE — agregar semana → mês antes de importar.
// - SINAN/DATASUS (TABNET ou microdados): casos prováveis por
//   município de residência e mês de primeiros sintomas, população
//   IBGE do ano correspondente.
// O parser é defensivo: linha inválida é REJEITADA e contada (nunca
// vira zero silencioso), tamanho e quantidade de linhas têm teto, e
// nenhum campo é interpretado como HTML/fórmula.

export const MAX_LINHAS = 400000; // Brasil real: 5.570 municípios × 48 meses ≈ 267 mil (auditoria 13/12)
export const MAX_CARACTERES = 20_000_000;

const UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
]);

function dividirLinha(linha, separador) {
  const campos = [];
  let atual = "";
  let dentroAspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (dentroAspas) {
      if (c === '"' && linha[i + 1] === '"') { atual += '"'; i += 1; }
      else if (c === '"') dentroAspas = false;
      else atual += c;
    } else if (c === '"') dentroAspas = true;
    else if (c === separador) { campos.push(atual); atual = ""; }
    else atual += c;
  }
  campos.push(atual);
  return campos.map((c) => c.trim());
}

// Inteiro estrito (auditoria 13/12): só dígitos ou milhar pt-BR
// (1.234.567). Antes, remover todos os pontos transformava "1.5" em
// 15 casos — corrupção silenciosa de dado de saúde.
function inteiro(valor) {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  if (!/^-?\d+$/.test(limpo) && !/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) return null;
  const n = Number(limpo.replace(/\./g, ""));
  return Number.isSafeInteger(n) ? n : null;
}

export const MAX_CASOS_LINHA = 10_000_000;
export const MAX_POPULACAO_LINHA = 300_000_000;

// Retorna { linhas, rejeitadas: [{numero, motivo}], erro } — erro só
// para problema estrutural (vazio, gigante, cabeçalho errado).
export function parseCsvDengue(texto, origem = "importado") {
  if (typeof texto !== "string" || texto.trim() === "") {
    return { linhas: [], rejeitadas: [], erro: "arquivo vazio" };
  }
  if (texto.length > MAX_CARACTERES) {
    return { linhas: [], rejeitadas: [], erro: "arquivo acima do teto de tamanho" };
  }
  const brutas = texto.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).filter((l) => l.trim() !== "");
  if (brutas.length < 2) return { linhas: [], rejeitadas: [], erro: "sem linhas de dados" };
  if (brutas.length - 1 > MAX_LINHAS) {
    return { linhas: [], rejeitadas: [], erro: "linhas acima do teto" };
  }
  const separador = brutas[0].includes(";") ? ";" : ",";
  const cabecalho = dividirLinha(brutas[0], separador).map((c) =>
    c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(),
  );
  const esperado = ["municipio", "uf", "ano", "mes", "casos", "populacao"];
  if (cabecalho.length !== esperado.length || esperado.some((c, i) => cabecalho[i] !== c)) {
    return {
      linhas: [], rejeitadas: [],
      erro: `cabeçalho esperado: ${esperado.join(separador)}`,
    };
  }

  const linhas = [];
  const rejeitadas = [];
  const vistos = new Set();
  for (let i = 1; i < brutas.length; i += 1) {
    const numero = i + 1;
    const campos = dividirLinha(brutas[i], separador);
    if (campos.length !== 6) { rejeitadas.push({ numero, motivo: "número de colunas diferente de 6" }); continue; }
    const [municipio, ufBruta, anoBruto, mesBruto, casosBruto, popBruta] = campos;
    const uf = ufBruta.toUpperCase();
    const ano = inteiro(anoBruto);
    const mes = inteiro(mesBruto);
    const casos = inteiro(casosBruto);
    const populacao = inteiro(popBruta);
    // AUD-06 21/12/2026: caractere de controle no nome entrava e
    // contaminava tela/exportação; ano futuro entrava como realizado
    // e distorcia painel/projeção; casos acima da população gerava
    // incidência impossível (>100 mil/100 mil). Tudo rejeitado e
    // contado, nunca zero silencioso.
    // eslint-disable-next-line no-control-regex -- controle é o alvo da rejeição
    if (!municipio || municipio.length > 120 || /[\u0000-\u001F\u007F]/.test(municipio)) { rejeitadas.push({ numero, motivo: "município inválido" }); continue; }
    if (!UFS.has(uf)) { rejeitadas.push({ numero, motivo: `UF inválida: ${ufBruta}` }); continue; }
    if (ano === null || ano < 2000 || ano > new Date().getFullYear()) { rejeitadas.push({ numero, motivo: "ano inválido (realizado não vem do futuro)" }); continue; }
    if (mes === null || mes < 1 || mes > 12) { rejeitadas.push({ numero, motivo: "mês inválido" }); continue; }
    if (casos === null || casos < 0 || casos > MAX_CASOS_LINHA) { rejeitadas.push({ numero, motivo: "casos inválido" }); continue; }
    if (populacao === null || populacao <= 0 || populacao > MAX_POPULACAO_LINHA) { rejeitadas.push({ numero, motivo: "população inválida" }); continue; }
    if (casos > populacao) { rejeitadas.push({ numero, motivo: "casos acima da população" }); continue; }
    const chave = JSON.stringify([
      municipio.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), uf, ano, mes,
    ]);
    if (vistos.has(chave)) { rejeitadas.push({ numero, motivo: "linha duplicada" }); continue; }
    vistos.add(chave);
    linhas.push({ municipio, uf, ano, mes, casos, populacao, origem });
  }
  return { linhas, rejeitadas, erro: null };
}
