# Arquitetura — Dengue Vivo

## Decisão central: procedência ou não entra

O produto é a confiança no número de saúde pública. A arquitetura
separa três naturezas e impede, por teste, que uma se disfarce de
outra:

```
src/data.mjs        contexto nacional REAL (fonte+data) +
                    gerador determinístico da série de EXEMPLO +
                    focos do checklist
src/analytics.mjs   funções puras: incidência, filtros, agregações,
                    ranking, projeção (mediana sazonal × tendência
                    limitada, intervalo MAD), backtest, CSV/JSON
src/pipeline.mjs    parser defensivo do CSV da fonte real
src/app.mjs         interface: só textContent, zero rede
data/               CSV/JSON gerados (scripts/export-data.mjs)
```

## Regras de integridade

1. **Real tem fonte, período e data** — `validarContexto()` reprova
   número sem URL https ou sem data de verificação.
2. **Exemplo é rotulado** em tela (aviso fixo), no README e em cada
   linha de dado (`origem: "exemplo"`); teste exige o rótulo.
3. **Projeção não é fato** — método escrito, intervalo, backtest com
   o erro do método, e recusa de projetar sem histórico suficiente.
4. **Importado é não confiável** — CSV do visitante passa por parser
   com tetos e validação; linha inválida é rejeitada e contada.

## Por que site estático sem build

Custo zero e superfície mínima: sem back-end não há dado de visitante
para vazar nem servidor para invadir. Zero dependência de runtime,
fontes do sistema, mapa de grade em CSS (sem biblioteca de mapa nem
tile externo). A única devDependency é `playwright-core`, para
verificar o console silencioso (A39) em Chromium headless real.

## Identidade visual

Folha de campo de agente de endemias: vermelho-tijolo, areia pautada
e verde-escuro; serifada de jornal, números em mono, carimbo no
título. Paleta própria, distinta dos projetos irmãos.

## Reuso em BI

`data/serie-exemplo.csv` (separador `;`) e `data/contexto-nacional.json`
abrem em Power BI/Excel/DuckDB. Regenerar com `npm run export-data`
após editar `src/data.mjs` — nunca editar o CSV à mão.
