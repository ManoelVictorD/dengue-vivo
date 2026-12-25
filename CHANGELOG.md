# Changelog — Dengue Vivo

## [Não publicado]

### Corrigido
- Testes de formatação atualizados para o hífen que o código já devolve
  para valor inválido, no lugar do travessão antigo.

### Adicionado
- Elevações ESP-01–21 aplicadas (especialistas 2026-12-18): documentação de produto/arquitetura/privacidade/SLO/rollback, release fechada com SBOM e atestação, acessibilidade de teclado, lint/format reais e dependências vigiadas.

## 1.0.0 — 2026-12-13

- Dashboard vivo da dengue por município: contexto nacional real do
  Ministério da Saúde (27/11/2026, verificado em 13/12/2026) com
  fonte+data em cada número; painel com filtros UF/município/período
  e busca, KPIs, série mensal, ranking por incidência; mapa de grade
  clicável; projeção 2027 vs. realizado com método transparente
  (mediana sazonal × tendência limitada, intervalo MAD, backtest);
  focos e checklist de prevenção; importação local de CSV real
  (InfoDengue/SINAN) e exportação do recorte.
- Série municipal padrão é dataset de exemplo sintético e
  determinístico, rotulado em tela, README e dados; pipeline de
  ingestão da fonte real pronto e documentado (`docs/pipeline.md`).
- Site estático sem build, zero dependência de runtime, identidade
  visual própria (vermelho-tijolo + areia + verde-escuro), CSP
  estrita, console silencioso verificado, CI completo de segurança
  e Pages via workflow.
