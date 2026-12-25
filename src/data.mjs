// data.mjs — camada de dados do Dengue Vivo.
//
// DUAS naturezas de número, nunca misturadas:
// 1. CONTEXTO_NACIONAL — números REAIS publicados pelo Ministério da
//    Saúde (página lida em 13/12/2026, publicação de 27/11/2026), cada
//    um com fonte, período e URL de conferência.
// 2. SERIE_EXEMPLO — série mensal por município GERADA de forma
//    determinística para demonstrar o dashboard (filtros, mapa,
//    projeção). É dataset de EXEMPLO, rotulado em tela e no README:
//    nenhum valor daqui é caso real de município nenhum. O pipeline
//    (src/pipeline.mjs + scripts/ingest.mjs + importação de CSV na
//    própria página) está pronto para a fonte real (InfoDengue/SINAN):
//    basta alimentar o CSV no formato documentado que a mesma
//    interface passa a mostrar dado real, com a fonte declarada.
//
// Por que exemplo e não coleta automática? A API do InfoDengue e os
// microdados do SINAN/DATASUS exigem coleta e harmonização próprias
// (semana epidemiológica, código IBGE, população estimada) que não
// devem ser simuladas por raspagem frágil. Publicar número municipal
// sem essa coleta verificada seria inventar fato de saúde pública —
// o rótulo de exemplo é a escolha honesta até a coleta entrar.

export const FONTE_MS = {
  nome: "Ministério da Saúde, notícia oficial (Dia D, Pará)",
  publicadoEm: "27/11/2026",
  verificadoEm: "13/12/2026",
  url: "https://www.gov.br/saude/pt-br/assuntos/noticias-para-os-estados/para/2026/novembro/ministerio-da-saude-promove-dia-d-de-combate-a-dengue-e-lanca-campanha-de-prevencao-as-arboviroses-no-para",
};

export const FONTE_INFODENGUE = {
  nome: "InfoDengue (Fiocruz/FGV, com apoio do Ministério da Saúde)",
  publicadoEm: "sistema contínuo desde 2015",
  verificadoEm: "13/12/2026",
  url: "https://info.dengue.mat.br/informacoes/",
};

// Números reais do contexto nacional — cada um com período e fonte.
export const CONTEXTO_NACIONAL = [
  {
    id: "casos-2026-jan-out",
    rotulo: "Casos prováveis de dengue no Brasil, jan a out/2026",
    valor: 489100,
    exibicao: "489,1 mil",
    periodo: "janeiro a outubro de 2026",
    fonte: FONTE_MS,
  },
  {
    id: "queda-2026",
    rotulo: "Redução vs. mesmo período de 2025 (1,5 milhão de casos)",
    valor: -67,
    exibicao: "−67%",
    periodo: "jan a out/2026 vs. jan a out/2025",
    fonte: FONTE_MS,
  },
  {
    id: "wolbachia-cobertura",
    rotulo: "Pessoas beneficiadas pelo Método Wolbachia (16 municípios)",
    valor: 5940000,
    exibicao: "5,94 milhões",
    periodo: "até novembro de 2026",
    fonte: FONTE_MS,
  },
  {
    id: "doses-2026",
    rotulo: "Doses da vacina contra dengue aplicadas em 2026 (10 a 14 anos)",
    valor: 5100000,
    exibicao: "mais de 5,1 milhões",
    periodo: "2026, até novembro",
    fonte: FONTE_MS,
  },
];

// Municípios do dataset de EXEMPLO. Nome e UF reais (para o filtro
// fazer sentido); população, casos e focos são valores sintéticos
// plausíveis, gerados abaixo — NÃO são estatísticas oficiais.
export const MUNICIPIOS_EXEMPLO = [
  { municipio: "Manaus", uf: "AM", populacao: 2060000, base: 42, fase: 0.4, x: 2, y: 1 },
  { municipio: "Belém", uf: "PA", populacao: 1300000, base: 38, fase: 0.2, x: 5, y: 1 },
  { municipio: "Fortaleza", uf: "CE", populacao: 2420000, base: 35, fase: 1.1, x: 8, y: 2 },
  { municipio: "Recife", uf: "PE", populacao: 1480000, base: 40, fase: 1.3, x: 9, y: 3 },
  { municipio: "Salvador", uf: "BA", populacao: 2410000, base: 33, fase: 0.9, x: 8, y: 4 },
  { municipio: "Brasília", uf: "DF", populacao: 2820000, base: 30, fase: 0.0, x: 5, y: 4 },
  { municipio: "Goiânia", uf: "GO", populacao: 1430000, base: 52, fase: 0.1, x: 5, y: 5 },
  { municipio: "Belo Horizonte", uf: "MG", populacao: 2310000, base: 48, fase: 0.3, x: 7, y: 6 },
  { municipio: "Rio de Janeiro", uf: "RJ", populacao: 6210000, base: 28, fase: 0.5, x: 8, y: 7 },
  { municipio: "São Paulo", uf: "SP", populacao: 11400000, base: 26, fase: 0.2, x: 6, y: 7 },
  { municipio: "Curitiba", uf: "PR", populacao: 1770000, base: 18, fase: 0.6, x: 6, y: 8 },
  { municipio: "Porto Alegre", uf: "RS", populacao: 1330000, base: 15, fase: 0.8, x: 5, y: 10 },
];

// Gerador determinístico da série de exemplo: sazonalidade anual
// (pico no verão/outono), tendência por ano e ruído pseudo-aleatório
// com semente fixa por município/mês. Mesma entrada → mesma saída,
// em qualquer máquina (testável). Anos 2023–2026, meses 1–12
// (2026 até outubro, para espelhar o período do contexto real).
const FATOR_ANO = { 2023: 1.0, 2024: 1.85, 2025: 0.92, 2026: 0.55 };

function ruidoSemeado(semente) {
  let h = semente >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295; // [0,1)
}

export function gerarSerieExemplo() {
  const linhas = [];
  MUNICIPIOS_EXEMPLO.forEach((m, idx) => {
    for (const ano of [2023, 2024, 2025, 2026]) {
      const ultimoMes = ano === 2026 ? 10 : 12;
      for (let mes = 1; mes <= ultimoMes; mes += 1) {
        const sazonal = 1 + 0.85 * Math.cos(((mes - 3.5 + m.fase) / 12) * 2 * Math.PI);
        const ruido = 0.75 + 0.5 * ruidoSemeado(idx * 10000 + ano * 100 + mes);
        const incidencia100k = m.base * FATOR_ANO[ano] * sazonal * ruido;
        const casos = Math.max(0, Math.round((incidencia100k * m.populacao) / 100000));
        linhas.push({
          municipio: m.municipio,
          uf: m.uf,
          ano,
          mes,
          casos,
          populacao: m.populacao,
          origem: "exemplo",
        });
      }
    }
  });
  return linhas;
}

export const ROTULO_EXEMPLO =
  "Dataset de EXEMPLO (sintético, determinístico), não são casos reais. " +
  "Importe um CSV do InfoDengue/SINAN para ver dado real nesta mesma tela.";

// Focos típicos de criadouro e checklist de prevenção. Conteúdo de
// orientação geral alinhado ao Ministério da Saúde (eliminar
// recipientes que acumulam água; calhas, pneus, garrafas, vasos —
// citados na notícia de 27/11/2026). Não é diagnóstico nem prescrição.
export const FOCOS = [
  { id: "caixa-dagua", titulo: "Caixa d'água e reservatórios", acao: "Manter tampados e vedados; verificar a tampa toda semana." },
  { id: "calhas", titulo: "Calhas e ralos", acao: "Desobstruir e deixar a água escoar; ralo sem uso fica tampado ou com tela." },
  { id: "pneus", titulo: "Pneus e recipientes no quintal", acao: "Guardar sob cobertura ou furar para drenar; nada que junte água da chuva." },
  { id: "vasos", titulo: "Vasos de planta e pratos", acao: "Esvaziar o prato ou encher com areia até a borda." },
  { id: "garrafas", titulo: "Garrafas, latas e baldes", acao: "Guardar de boca para baixo, sob teto." },
  { id: "piscina", titulo: "Piscina e fontes", acao: "Tratar a água com cloro e manter a bomba/filtro funcionando." },
  { id: "lixo", titulo: "Lixo e entulho", acao: "Saco fechado, coleta em dia; entulho não acumula água." },
  { id: "semana", titulo: "Vistoria de 10 minutos por semana", acao: "Um dia fixo para percorrer casa e quintal eliminando água parada." },
];
