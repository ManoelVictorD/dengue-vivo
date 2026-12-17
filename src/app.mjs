// app.mjs — interface do Dengue Vivo.
// Renderização só com textContent/createElement (zero innerHTML com
// dado), zero requisição de rede (CSP connect-src 'none'): importar
// CSV lê o arquivo localmente; exportar gera Blob local.
import {
  CONTEXTO_NACIONAL, FOCOS, FONTE_INFODENGUE, FONTE_MS,
  MUNICIPIOS_EXEMPLO, ROTULO_EXEMPLO, gerarSerieExemplo,
} from "./data.mjs";
import {
  agregar, backtest, filtrar, formatarDecimal, formatarNumero,
  gerarCsv, gerarJson, nivelAlerta, projetarAno, rankingMunicipios,
  serieMensal,
} from "./analytics.mjs";
import { parseCsvDengue } from "./pipeline.mjs";

// Frame-buster: o GitHub Pages não permite header frame-ancestors;
// se a página for embutida em outro site, tenta sair do frame.
if (window.top !== window.self) {
  try { window.top.location = window.self.location.href; } catch { /* cross-origin: segue */ }
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const $ = (id) => document.getElementById(id);

let dados = gerarSerieExemplo();
let origemAtual = "exemplo"; // "exemplo" | "importado"

function textoOrigem() {
  return origemAtual === "exemplo"
    ? ROTULO_EXEMPLO
    : "Dados importados por você nesta sessão (CSV local) — confira a fonte do arquivo antes de citar.";
}

function el(tag, classe, texto) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texto !== undefined) node.textContent = texto;
  return node;
}

// Tetos de render (auditoria 14/12): importar o Brasil inteiro
// (5.570 municípios) não pode criar milhares de nós a cada tecla.
const MAXIMO_BLOCOS_MAPA = 200;
const MAXIMO_OPCOES_SELECT = 500;

function preencherSelect(select, valores, rotuloTodos, selecionado) {
  select.replaceChildren();
  const todos = el("option", "", rotuloTodos);
  todos.value = rotuloTodos === "Todas as UFs" ? "todas" : "todos";
  select.append(todos);
  let visiveis = valores.slice(0, MAXIMO_OPCOES_SELECT);
  // O valor já selecionado nunca some do select por causa do teto.
  if (selecionado && valores.includes(selecionado) && !visiveis.includes(selecionado)) {
    visiveis = [...visiveis.slice(0, MAXIMO_OPCOES_SELECT - 1), selecionado];
  }
  for (const valor of visiveis) {
    const opcao = el("option", "", String(valor));
    opcao.value = String(valor);
    select.append(opcao);
  }
  if (valores.length > visiveis.length) {
    const aviso = el("option", "",
      `… mostrando ${visiveis.length} de ${formatarNumero(valores.length)} — refine pela UF ou pela busca`);
    aviso.disabled = true;
    select.append(aviso);
  }
}

function filtrosAtuais() {
  return {
    uf: $("filtro-uf").value,
    municipio: $("filtro-municipio").value,
    ano: $("filtro-ano").value,
    busca: $("filtro-busca").value,
  };
}

function renderContexto() {
  const grade = $("contexto-kpis");
  grade.replaceChildren();
  for (const item of CONTEXTO_NACIONAL) {
    const cartao = el("article", "kpi");
    cartao.append(
      el("p", "kpi-valor", item.exibicao),
      el("p", "kpi-rotulo", item.rotulo),
      el("p", "fonte", `Período: ${item.periodo} · Fonte: ${item.fonte.nome}, publicado em ${item.fonte.publicadoEm}, verificado em ${item.fonte.verificadoEm}.`),
    );
    grade.append(cartao);
  }
  const fonte = $("contexto-fonte");
  fonte.replaceChildren(document.createTextNode("Conferir na fonte: "));
  const link = el("a", "", "Ministério da Saúde — notícia de 27/11/2026");
  link.href = FONTE_MS.url;
  link.rel = "noopener noreferrer";
  fonte.append(link, document.createTextNode("."));
}

function renderBarras(container, itens, aoClicar) {
  container.replaceChildren();
  const maximo = Math.max(1, ...itens.map((i) => i.valor));
  for (const item of itens) {
    const linha = el("button", "barra-linha");
    linha.type = "button";
    const trilho = el("span", "barra-trilho");
    const barra = el("span", item.classe ? `barra ${item.classe}` : "barra");
    barra.style.width = `${Math.max(1, (item.valor / maximo) * 100)}%`;
    trilho.append(barra);
    linha.append(
      el("span", "", item.rotulo),
      trilho,
      el("span", "barra-valor", formatarNumero(item.valor)),
    );
    linha.addEventListener("click", () => aoClicar(item));
    container.append(linha);
  }
  if (itens.length === 0) container.append(el("p", "nota", "Sem dados no recorte filtrado."));
}

function renderPainel() {
  const recorte = filtrar(dados, filtrosAtuais());
  const resumo = agregar(recorte);
  $("kpi-casos").textContent = formatarNumero(resumo.casos);
  $("kpi-incidencia").textContent =
    resumo.incidencia100k === null ? "—" : formatarDecimal(resumo.incidencia100k);
  $("kpi-municipios").textContent = formatarNumero(resumo.municipios);

  const serie = serieMensal(recorte);
  const pico = serie.reduce((a, b) => (b.casos > (a?.casos ?? -1) ? b : a), null);
  $("kpi-pico").textContent = pico
    ? `${MESES[Number(pico.periodo.slice(5)) - 1]}/${pico.periodo.slice(0, 4)}`
    : "—";

  renderBarras(
    $("serie-grafico"),
    serie.map((s) => ({
      rotulo: `${MESES[Number(s.periodo.slice(5)) - 1]}/${s.periodo.slice(2, 4)}`,
      valor: s.casos,
      periodo: s.periodo,
    })),
    (item) => {
      $("serie-detalhe").textContent =
        `${item.periodo}: ${formatarNumero(item.valor)} casos no recorte. ${textoOrigem()}`;
    },
  );
  $("serie-detalhe").textContent = pico
    ? `Pico do recorte: ${pico.periodo} com ${formatarNumero(pico.casos)} casos. Clique numa barra para o detalhe.`
    : "Sem dados no recorte filtrado.";

  const corpo = $("tabela-ranking").querySelector("tbody");
  corpo.replaceChildren();
  // Teto de render (auditoria 13/12): importar o Brasil inteiro não
  // pode congelar a aba desenhando milhares de linhas a cada tecla.
  const ranking = rankingMunicipios(recorte, dados);
  for (const m of ranking.slice(0, 200)) {
    const nivel = nivelAlerta(m.incidencia100k);
    const linha = el("tr");
    const selo = el("span", `selo ${nivel.classe}`, nivel.rotulo);
    const celulaSelo = el("td");
    celulaSelo.append(selo);
    linha.append(
      el("td", "", m.municipio),
      el("td", "", m.uf),
      el("td", "numero", formatarNumero(m.casos)),
      el("td", "numero", m.incidencia100k === null ? "—" : formatarDecimal(m.incidencia100k)),
      el("td", "numero", m.variacaoAnoAnteriorPct === null
        ? "—"
        : `${m.variacaoAnoAnteriorPct >= 0 ? "+" : ""}${formatarDecimal(m.variacaoAnoAnteriorPct)}%`),
      celulaSelo,
    );
    corpo.append(linha);
  }
  if (ranking.length > 200) {
    const linha = el("tr");
    const celula = el("td", "", `Mostrando os 200 municípios de maior incidência de ${formatarNumero(ranking.length)} no recorte — refine o filtro para ver os demais.`);
    celula.colSpan = 6;
    linha.append(celula);
    corpo.append(linha);
  }
  if (corpo.children.length === 0) {
    const linha = el("tr");
    const celula = el("td", "", "Nenhum município no recorte.");
    celula.colSpan = 6;
    linha.append(celula);
    corpo.append(linha);
  }
  document.querySelectorAll("[data-origem]").forEach((node) => {
    node.textContent = textoOrigem();
  });
  renderMapa();
  renderProjecao();
}

function renderMapa() {
  const ano = $("filtro-ano").value;
  const grade = $("mapa-grade");
  grade.replaceChildren();
  // Posições da grade vêm do cadastro de exemplo; município importado
  // fora do cadastro entra ao final, sem posição geográfica.
  const posicoes = new Map(MUNICIPIOS_EXEMPLO.map((m) => [JSON.stringify([m.municipio, m.uf]), m]));
  const recorteAno = ano === "todos" ? dados : dados.filter((l) => l.ano === Number(ano));
  const ranking = rankingMunicipios(recorteAno, dados);
  const porChave = new Map(ranking.map((m) => [JSON.stringify([m.municipio, m.uf]), m]));
  const todasChaves = [...new Set([...porChave.keys(), ...posicoes.keys()])];
  const chaves = todasChaves.slice(0, MAXIMO_BLOCOS_MAPA);

  for (const chave of chaves) {
    const m = porChave.get(chave);
    const pos = posicoes.get(chave);
    const [municipio, uf] = JSON.parse(chave);
    const nivel = nivelAlerta(m?.incidencia100k ?? null);
    const bloco = el("button", `mapa-bloco ${nivel.classe}`);
    bloco.type = "button";
    if (pos) {
      bloco.style.gridColumn = String(pos.x);
      bloco.style.gridRow = String(pos.y);
    }
    const rotuloUf = el("span", "", uf);
    rotuloUf.setAttribute("aria-hidden", "true");
    const rotuloIncidencia = el("small", "", m?.incidencia100k == null ? "—" : formatarDecimal(m.incidencia100k, 0));
    rotuloIncidencia.setAttribute("aria-hidden", "true");
    bloco.append(rotuloUf, rotuloIncidencia);
    bloco.title = `${municipio} (${uf})`;
    bloco.setAttribute("aria-label", `${uf}${m?.incidencia100k == null ? "—" : formatarDecimal(m.incidencia100k, 0)} — ${municipio}, ${uf}: incidência ${m?.incidencia100k == null ? "sem dado" : formatarDecimal(m.incidencia100k)} por 100 mil`);
    bloco.addEventListener("click", () => {
      $("filtro-uf").value = uf;
      atualizarMunicipios();
      $("filtro-municipio").value = municipio;
      $("mapa-detalhe").textContent =
        `${municipio} (${uf}): ${m ? `${formatarNumero(m.casos)} casos, incidência ${formatarDecimal(m.incidencia100k)} por 100 mil no período do mapa` : "sem dado no período do mapa"}. Painel filtrado por este município. ${textoOrigem()}`;
      renderPainel();
    });
    grade.append(bloco);
  }
  if (todasChaves.length > chaves.length) {
    $("mapa-detalhe").textContent =
      `Mapa mostrando os ${chaves.length} municípios de maior incidência de ` +
      `${formatarNumero(todasChaves.length)} no recorte — refine o filtro para ver os demais. ` +
      "Clique num bloco para filtrar o painel pelo município.";
  } else if (!$("mapa-detalhe").textContent) {
    $("mapa-detalhe").textContent = "Clique num bloco para filtrar o painel pelo município.";
  }
}

function renderProjecao() {
  const { uf, municipio, busca } = filtrosAtuais();
  const base = filtrar(dados, { uf, municipio, ano: "todos", busca });
  const projecao = projetarAno(base, 2027);
  const resumo = $("projecao-resumo");
  const corpo = $("tabela-projecao").querySelector("tbody");
  corpo.replaceChildren();

  if (!projecao) {
    resumo.replaceChildren(el("p", "detalhe",
      "Histórico insuficiente para projetar 2027 neste recorte (são necessários pelo menos 2 anos completos). Sem base, o dashboard não chuta."));
    $("projecao-grafico").replaceChildren();
    $("backtest").textContent = "";
    return;
  }

  const realizado2026 = base
    .filter((l) => l.ano === 2026)
    .reduce((s, l) => s + l.casos, 0);
  resumo.replaceChildren(el("p", "detalhe",
    `Projeção 2027 (método ingênuo, NÃO é fato): ${formatarNumero(projecao.total)} casos ` +
    `(intervalo ${formatarNumero(projecao.totalInferior)}–${formatarNumero(projecao.totalSuperior)}), ` +
    `tendência ${formatarDecimal(projecao.tendencia, 2)}× sobre a mediana de ${projecao.anosHistoricos.join(", ")}. ` +
    `Realizado em 2026 no mesmo recorte: ${formatarNumero(realizado2026)} casos (ano parcial no dataset de exemplo: jan–out).`));

  renderBarras(
    $("projecao-grafico"),
    projecao.meses.map((m) => ({
      rotulo: `${MESES[m.mes - 1]}/27`,
      valor: m.projecao,
      classe: "projecao",
      detalhe: m,
    })),
    (item) => {
      const m = item.detalhe;
      $("projecao-detalhe").textContent =
        `${MESES[m.mes - 1]}/2027: projeção ${formatarNumero(m.projecao)} casos ` +
        `(base histórica ${formatarNumero(m.base)}, intervalo ${formatarNumero(m.inferior)}–${formatarNumero(m.superior)}). ` +
        "Projeção de método ingênuo — não é previsão oficial.";
    },
  );
  $("projecao-detalhe").textContent = "Clique num mês projetado para ver base e intervalo.";

  for (const m of projecao.meses) {
    const linha = el("tr");
    linha.append(
      el("td", "", `${MESES[m.mes - 1]}/2027`),
      el("td", "numero", formatarNumero(m.base)),
      el("td", "numero", formatarNumero(m.projecao)),
      el("td", "numero", `${formatarNumero(m.inferior)} – ${formatarNumero(m.superior)}`),
    );
    corpo.append(linha);
  }

  const anos = [...new Set(base.map((l) => l.ano))].sort((a, b) => b - a);
  const bt = anos.map((ano) => backtest(base, ano)).find(Boolean);
  $("backtest").textContent = bt
    ? `Backtest do método: projetando ${bt.ano} só com os anos anteriores, sairia ${formatarNumero(bt.projetado)} casos; o realizado foi ${formatarNumero(bt.realizado)} (erro de ${formatarDecimal(bt.erroPct)}%; realizado ${bt.dentroDoIntervalo ? "dentro" : "FORA"} do intervalo projetado). É esse erro que acompanha a projeção de 2027.`
    : "Backtest indisponível: sem ano realizado com histórico anterior suficiente neste recorte.";
}

function renderChecklist() {
  const lista = $("checklist");
  lista.replaceChildren();
  const atualizar = () => {
    const marcados = lista.querySelectorAll("input:checked").length;
    $("checklist-progresso").textContent =
      `${marcados} de ${FOCOS.length} focos verificados nesta sessão. ` +
      (marcados === FOCOS.length
        ? "Casa vistoriada — repita toda semana, o mosquito não tira folga."
        : "Faltam focos: 10 minutos de vistoria resolvem a maioria.");
  };
  for (const foco of FOCOS) {
    const item = el("li");
    const rotulo = el("label");
    const caixa = el("input");
    caixa.type = "checkbox";
    caixa.addEventListener("change", () => {
      item.classList.toggle("feito", caixa.checked);
      atualizar();
    });
    const texto = el("span");
    texto.append(el("strong", "", foco.titulo), document.createElement("br"),
      document.createTextNode(foco.acao));
    rotulo.append(caixa, texto);
    item.append(rotulo);
    lista.append(item);
  }
  atualizar();
}

function renderFontes() {
  const caixa = $("fontes-lista");
  caixa.replaceChildren();
  const itens = [
    [`Contexto nacional (real): ${FONTE_MS.nome}, publicado em ${FONTE_MS.publicadoEm}, verificado em ${FONTE_MS.verificadoEm}.`, FONTE_MS.url],
    [`Fonte real do pipeline: ${FONTE_INFODENGUE.nome} — casos notificados no SINAN por município, população IBGE, nowcasting e alertas semanais; verificado em ${FONTE_INFODENGUE.verificadoEm}.`, FONTE_INFODENGUE.url],
  ];
  for (const [texto, url] of itens) {
    const p = el("p");
    const link = el("a", "", "conferir na fonte");
    link.href = url;
    link.rel = "noopener noreferrer";
    p.append(document.createTextNode(`${texto} `), link, document.createTextNode("."));
    caixa.append(p);
  }
  caixa.append(el("p", "nota",
    "Série municipal exibida por padrão: dataset de EXEMPLO sintético e determinístico (gerado em src/data.mjs), rotulado em toda a tela. Nenhum caso municipal aqui é estatística oficial até você importar o CSV da fonte real."));
}

function atualizarMunicipios() {
  const uf = $("filtro-uf").value;
  const municipios = [...new Set(
    dados.filter((l) => uf === "todas" || l.uf === uf).map((l) => l.municipio),
  )].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const anterior = $("filtro-municipio").value;
  preencherSelect($("filtro-municipio"), municipios, "Todos os municípios", anterior);
  if (municipios.includes(anterior)) $("filtro-municipio").value = anterior;
}

function atualizarFiltros() {
  const ufs = [...new Set(dados.map((l) => l.uf))].sort();
  const anos = [...new Set(dados.map((l) => l.ano))].sort((a, b) => b - a);
  preencherSelect($("filtro-uf"), ufs, "Todas as UFs");
  preencherSelect($("filtro-ano"), anos, "Todos os anos");
  if (anos.includes(2026)) $("filtro-ano").value = "2026";
  atualizarMunicipios();
}

function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = el("a");
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

function aplicarOrigem() {
  const aviso = $("aviso-origem");
  aviso.textContent = textoOrigem();
  aviso.classList.toggle("real", origemAtual !== "exemplo");
}

$("filtro-uf").addEventListener("change", () => { atualizarMunicipios(); renderPainel(); });
$("filtro-municipio").addEventListener("change", renderPainel);
$("filtro-ano").addEventListener("change", renderPainel);
let buscaTimer = null;
$("filtro-busca").addEventListener("input", () => {
  // Debounce: renderizar o painel inteiro a cada tecla congela com
  // import grande; 150 ms depois da última tecla basta.
  clearTimeout(buscaTimer);
  buscaTimer = setTimeout(renderPainel, 150);
});
$("exportar-csv").addEventListener("click", () =>
  baixar("dengue-vivo-recorte.csv", gerarCsv(filtrar(dados, filtrosAtuais())), "text/csv;charset=utf-8"));
$("exportar-json").addEventListener("click", () =>
  baixar("dengue-vivo-recorte.json", gerarJson(filtrar(dados, filtrosAtuais())), "application/json"));
$("restaurar-exemplo").addEventListener("click", () => {
  dados = gerarSerieExemplo();
  origemAtual = "exemplo";
  aplicarOrigem();
  atualizarFiltros();
  renderPainel();
  $("importacao-status").textContent = "Dataset de exemplo restaurado (rotulado como exemplo).";
});
$("importar-csv").addEventListener("change", async (evento) => {
  const arquivo = evento.target.files?.[0];
  if (!arquivo) return;
  // Teto ANTES de ler (auditoria 13/12): arquivo de GB estourava a
  // memória antes da recusa do parser.
  if (arquivo.size > 20_000_000) {
    $("importacao-status").textContent =
      "Importação recusada: arquivo acima do teto de 20 MB. O painel continua com os dados anteriores.";
    return;
  }
  const texto = await arquivo.text();
  const { linhas, rejeitadas, erro } = parseCsvDengue(texto, "importado");
  if (erro || linhas.length === 0) {
    $("importacao-status").textContent =
      `Importação recusada: ${erro ?? "nenhuma linha válida"}. O painel continua com os dados anteriores.`;
    return;
  }
  dados = linhas;
  origemAtual = "importado";
  aplicarOrigem();
  atualizarFiltros();
  renderPainel();
  $("importacao-status").textContent =
    `Importadas ${formatarNumero(linhas.length)} linhas de ${arquivo.name} (leitura local, nada enviado). ` +
    (rejeitadas.length
      ? `${formatarNumero(rejeitadas.length)} linha(s) rejeitada(s) por validação (ex.: linha ${rejeitadas[0].numero}: ${rejeitadas[0].motivo}).`
      : "Nenhuma linha rejeitada.");
});

aplicarOrigem();
renderContexto();
atualizarFiltros();
renderPainel();
renderChecklist();
renderFontes();
document.querySelector?.("[data-estado=\"carregando\"]")?.remove();
