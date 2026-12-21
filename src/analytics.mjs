// analytics.mjs — funções puras e testáveis do Dengue Vivo:
// incidência, agregações, filtros, projeção transparente e exportação.
// Nenhuma função aqui inventa número: ou agrega o que recebeu, ou
// projeta com método escrito e intervalo — projeção nunca é fato.

export function formatarNumero(valor) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return "—";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(valor);
}

export function formatarDecimal(valor, casas = 1) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

// Incidência por 100 mil habitantes. População inválida → null
// (nunca NaN/Infinity na tela).
export function incidencia100k(casos, populacao) {
  if (!Number.isFinite(casos) || !Number.isFinite(populacao)) return null;
  if (casos < 0 || populacao <= 0) return null;
  return (casos / populacao) * 100000;
}

export function normalizarTexto(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// Filtro UF / município / período. Valores "todas"/"todos"/"" = sem
// filtro naquele eixo. Busca de município ignora acento e caixa.
export function filtrar(linhas, { uf = "todas", municipio = "todos", ano = "todos", busca = "" } = {}) {
  const lista = Array.isArray(linhas) ? linhas : [];
  const termo = normalizarTexto(busca);
  return lista.filter((l) => {
    if (!l || typeof l !== "object") return false;
    if (uf !== "todas" && l.uf !== uf) return false;
    if (municipio !== "todos" && l.municipio !== municipio) return false;
    if (ano !== "todos" && l.ano !== Number(ano)) return false;
    if (termo && !normalizarTexto(l.municipio).includes(termo)) return false;
    return true;
  });
}

export function agregar(linhas) {
  const lista = Array.isArray(linhas) ? linhas : [];
  let casos = 0;
  const municipios = new Map(); // chave municipio|uf → população (uma vez)
  for (const l of lista) {
    if (!l || !Number.isFinite(l.casos)) continue;
    casos += l.casos;
    const chave = JSON.stringify([l.municipio, l.uf]);
    if (Number.isFinite(l.populacao) && l.populacao > 0) {
      municipios.set(chave, Math.max(municipios.get(chave) ?? 0, l.populacao));
    }
  }
  const populacao = [...municipios.values()].reduce((a, b) => a + b, 0);
  return {
    casos,
    populacao,
    municipios: municipios.size,
    incidencia100k: incidencia100k(casos, populacao),
  };
}

// Série mensal somada (para o gráfico), ordenada por ano/mês.
export function serieMensal(linhas) {
  const mapa = new Map();
  for (const l of Array.isArray(linhas) ? linhas : []) {
    if (!l || !Number.isFinite(l.casos) || !Number.isInteger(l.ano) || !Number.isInteger(l.mes)) continue;
    const chave = `${l.ano}-${String(l.mes).padStart(2, "0")}`;
    mapa.set(chave, (mapa.get(chave) ?? 0) + l.casos);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodo, casos]) => ({ periodo, casos }));
}

// Ranking por município no recorte: casos, incidência ANUALIZADA e
// variação vs. ano anterior. Auditoria 13/12: (1) era O(M·N) —
// variacaoAnoAnterior varria todas as linhas por município (5,9 s p/
// 10 mil municípios); agora uma passada só. (2) Com recorte multi-ano,
// somar casos de vários anos e dividir pela população da 1ª linha
// inflava incidência/alerta e a variação comparava multi-ano com 1
// ano; agora incidência = média anual de casos / população máxima do
// município, e variação = último ano do recorte vs. ano anterior a
// ele no conjunto completo.
export function rankingMunicipios(linhas, todas = linhas) {
  const porMunicipio = new Map();
  for (const l of Array.isArray(linhas) ? linhas : []) {
    if (!l || !Number.isFinite(l.casos) || !Number.isInteger(l.ano)) continue;
    const chave = JSON.stringify([l.municipio, l.uf]);
    const atual = porMunicipio.get(chave) ?? {
      municipio: l.municipio, uf: l.uf, casos: 0, populacao: 0, ano: l.ano,
      anos: new Set(), casosUltimoAno: 0,
    };
    atual.casos += l.casos;
    atual.anos.add(l.ano);
    if (Number.isFinite(l.populacao) && l.populacao > atual.populacao) atual.populacao = l.populacao;
    if (l.ano > atual.ano) { atual.ano = l.ano; atual.casosUltimoAno = 0; }
    if (l.ano === atual.ano) atual.casosUltimoAno += l.casos;
    porMunicipio.set(chave, atual);
  }
  // Totais do ano anterior por município, numa passada sobre `todas`.
  const anteriorPorChave = new Map();
  for (const l of Array.isArray(todas) ? todas : []) {
    if (!l || !Number.isFinite(l.casos) || !Number.isInteger(l.ano)) continue;
    const chave = JSON.stringify([l.municipio, l.uf]);
    const m = porMunicipio.get(chave);
    if (m && l.ano === m.ano - 1) {
      anteriorPorChave.set(chave, (anteriorPorChave.get(chave) ?? 0) + l.casos);
    }
  }
  return [...porMunicipio.entries()]
    .map(([chave, m]) => {
      const anterior = anteriorPorChave.get(chave) ?? 0;
      const { anos, casosUltimoAno, ...resto } = m;
      return {
        ...resto,
        populacao: m.populacao > 0 ? m.populacao : null,
        incidencia100k: incidencia100k(m.casos / Math.max(1, anos.size), m.populacao),
        variacaoAnoAnteriorPct:
          anterior > 0 ? ((casosUltimoAno - anterior) / anterior) * 100 : null,
      };
    })
    .sort((a, b) => (b.incidencia100k ?? -1) - (a.incidencia100k ?? -1));
}

export function variacaoAnoAnterior(todas, { municipio, uf, ano, casos }) {
  if (!Number.isInteger(ano)) return null;
  const anterior = (Array.isArray(todas) ? todas : [])
    .filter((l) => l && l.municipio === municipio && l.uf === uf && l.ano === ano - 1)
    .reduce((soma, l) => soma + (Number.isFinite(l.casos) ? l.casos : 0), 0);
  if (anterior <= 0 || !Number.isFinite(casos)) return null;
  return ((casos - anterior) / anterior) * 100;
}

// ------------------------------------------------------------------
// Projeção transparente (método escrito, nunca fato):
//
// Para cada mês do ano-alvo:
//   base(mês) = mediana dos casos daquele mês nos anos históricos
//               disponíveis (sazonalidade observada);
//   tendência = razão entre o total do último ano completo e a
//               mediana dos totais anuais, LIMITADA a [0,5 ; 1,5]
//               para um ano epidêmico não explodir a projeção;
//   projeção(mês) = base(mês) × tendência;
//   intervalo = projeção ± desvio absoluto mediano (MAD) dos mesmos
//               meses históricos, com piso em zero.
// Sem pelo menos 2 anos históricos completos, retorna null — o
// dashboard mostra "histórico insuficiente" em vez de chutar.
// É um método ingênuo de referência (baseline), NÃO é modelo
// epidemiológico: não usa clima, Rt, sorotipo, vacinação nem
// nowcasting (isso é o trabalho do InfoDengue). Serve para comparar
// "se o padrão se repetir" contra o realizado, com o erro do
// backtest ao lado.
// ------------------------------------------------------------------
export function mediana(valores) {
  const v = (Array.isArray(valores) ? valores : [])
    .filter((x) => Number.isFinite(x))
    .sort((a, b) => a - b);
  if (v.length === 0) return null;
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

export function projetarAno(linhas, anoAlvo) {
  // Uma passada só (auditoria 14/12): agrega ano -> {meses presentes,
  // total, casos por mês}. Antes refiltrava a lista inteira por ano,
  // por total e por mês×ano (centenas de passadas em 267 mil linhas).
  const porAno = new Map();
  for (const l of Array.isArray(linhas) ? linhas : []) {
    if (!l || !Number.isFinite(l.casos) || !Number.isInteger(l.ano)
        || !Number.isInteger(l.mes) || l.mes < 1 || l.mes > 12 || l.ano >= anoAlvo) continue;
    let agg = porAno.get(l.ano);
    if (!agg) {
      agg = { mesesPresentes: new Set(), total: 0, porMes: new Array(13).fill(0) };
      porAno.set(l.ano, agg);
    }
    agg.mesesPresentes.add(l.mes);
    agg.total += l.casos;
    agg.porMes[l.mes] += l.casos;
  }
  const anosCompletos = [...porAno.entries()]
    .filter(([, agg]) => agg.mesesPresentes.size >= 12)
    .map(([ano]) => ano)
    .sort((a, b) => a - b);
  if (anosCompletos.length < 2) return null;

  const totais = anosCompletos.map((ano) => porAno.get(ano).total);
  const ultimoTotal = totais[totais.length - 1];
  const medianaTotais = mediana(totais);
  if (!medianaTotais || medianaTotais <= 0) return null;
  const tendenciaBruta = ultimoTotal / medianaTotais;
  const tendencia = Math.min(1.5, Math.max(0.5, tendenciaBruta));

  const meses = [];
  for (let mes = 1; mes <= 12; mes += 1) {
    const historico = anosCompletos.map((ano) => porAno.get(ano).porMes[mes]);
    const base = mediana(historico);
    if (base === null) return null;
    const mad = mediana(historico.map((v) => Math.abs(v - base))) ?? 0;
    const projecao = base * tendencia;
    meses.push({
      mes,
      base: Math.round(base),
      projecao: Math.round(projecao),
      inferior: Math.max(0, Math.round(projecao - mad * tendencia)),
      superior: Math.round(projecao + mad * tendencia),
    });
  }
  return {
    anoAlvo,
    anosHistoricos: anosCompletos,
    tendencia,
    tendenciaBruta,
    meses,
    total: meses.reduce((s, m) => s + m.projecao, 0),
    totalInferior: meses.reduce((s, m) => s + m.inferior, 0),
    totalSuperior: meses.reduce((s, m) => s + m.superior, 0),
  };
}

// Backtest: projeta um ano já realizado usando só os anos anteriores
// e mede o erro. É a prova honesta de quanto o método acerta/erra.
export function backtest(linhas, anoRealizado) {
  const projecao = projetarAno(linhas, anoRealizado);
  if (!projecao) return null;
  const realizado = (Array.isArray(linhas) ? linhas : [])
    .filter((l) => l && l.ano === anoRealizado && Number.isFinite(l.casos))
    .reduce((s, l) => s + l.casos, 0);
  if (realizado <= 0) return null;
  return {
    ano: anoRealizado,
    projetado: projecao.total,
    realizado,
    erroPct: ((projecao.total - realizado) / realizado) * 100,
    dentroDoIntervalo: realizado >= projecao.totalInferior && realizado <= projecao.totalSuperior,
  };
}

// Nível de alerta descritivo pela incidência anual (faixas simples
// de leitura, NÃO é a classificação oficial do InfoDengue/MS).
export function nivelAlerta(incidencia) {
  if (!Number.isFinite(incidencia) || incidencia < 0) return { rotulo: "sem dado", classe: "sem-dado" };
  if (incidencia < 100) return { rotulo: "baixo", classe: "baixo" };
  if (incidencia < 300) return { rotulo: "moderado", classe: "moderado" };
  if (incidencia < 600) return { rotulo: "alto", classe: "alto" };
  return { rotulo: "muito alto", classe: "muito-alto" };
}

// Exportação CSV com escape anti-fórmula (célula começando com
// =, +, -, @ ganha apóstrofo) e aspas duplicadas.
export function celulaCsv(valor) {
  let texto = String(valor ?? "");
  // Anti-fórmula inclusive com espaço/pipe inicial (auditoria 14/12):
  // planilha que faz trim executaria " =2+5"; "|" também é gatilho legado.
  if (/^\s*[=+\-@|]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

export function gerarCsv(linhas) {
  const cabecalho = "municipio;uf;ano;mes;casos;populacao;incidencia_100k;origem";
  const corpo = (Array.isArray(linhas) ? linhas : []).map((l) => {
    const inc = incidencia100k(l?.casos, l?.populacao);
    // AUD-06 21/12/2026: campo numérico adulterado ("=2+5") saía cru
    // na exportação. Número finito sai como número; qualquer outra
    // coisa passa pela célula anti-fórmula.
    const numero = (v) => (Number.isFinite(v) ? v : v == null ? "" : celulaCsv(v));
    return [
      celulaCsv(l?.municipio), celulaCsv(l?.uf), numero(l?.ano), numero(l?.mes),
      numero(l?.casos), numero(l?.populacao),
      inc === null ? "" : inc.toFixed(2).replace(".", ","),
      celulaCsv(l?.origem ?? ""),
    ].join(";");
  });
  return [cabecalho, ...corpo].join("\n") + "\n";
}

export function gerarJson(linhas) {
  return JSON.stringify(Array.isArray(linhas) ? linhas : [], null, 2);
}

// Validação estrutural do contexto nacional: número real sem fonte
// com URL https e período não entra na vitrine.
export function validarContexto(contexto) {
  const problemas = [];
  const ids = new Set();
  for (const item of Array.isArray(contexto) ? contexto : []) {
    if (!item?.id || ids.has(item.id)) problemas.push(`id ausente/duplicado: ${item?.id}`);
    ids.add(item?.id);
    if (!Number.isFinite(item?.valor)) problemas.push(`${item?.id}: valor não finito`);
    if (!item?.periodo) problemas.push(`${item?.id}: sem período`);
    if (!item?.fonte?.url?.startsWith("https://")) problemas.push(`${item?.id}: fonte sem URL https`);
    if (!item?.fonte?.verificadoEm) problemas.push(`${item?.id}: fonte sem data de verificação`);
  }
  return problemas;
}
