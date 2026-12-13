# Teste adversário — Dengue Vivo (antes da publicação)

| Vetor | Resultado | Prova |
|---|---|---|
| XSS pela busca/CSV (`<script>`, `{{7*7}}`, `${7*7}`) | Texto tratado como texto; nenhum HTML interpretado | `tests/fuzz.test.js` (2.000 linhas hostis) + renderização só com `textContent` (`tests/security.test.js`) |
| CSV gigante / flood de linhas | Recusado por teto de caracteres/linhas antes de processar | `tests/fuzz.test.js`, `src/pipeline.mjs` |
| Linha inválida virando zero silencioso | Rejeitada e contada com motivo; painel mantém dados anteriores se nada for válido | `tests/pipeline.test.js`, `src/app.mjs` |
| Injeção de fórmula no CSV exportado (`=cmd|...`, `+2+2`, `@SUM`) | Célula neutralizada com apóstrofo e aspas | `tests/analytics.test.js`, `tests/fuzz.test.js` |
| Projeção com histórico absurdo/curto | Tendência limitada a [0,5; 1,5]; sem 2 anos completos retorna null e a tela diz que não chuta | `tests/analytics.test.js`, `tests/fuzz.test.js` |
| Exemplo disfarçado de fato | Rótulo em tela/README/dados exigido por teste | `tests/security.test.js` |
| Número real sem fonte na vitrine | `validarContexto()` reprova; exportador aborta | `tests/analytics.test.js` |
| Framing em site de terceiro | Frame-buster; sem header no Pages, compensação registrada | `src/app.mjs`, THREAT-MODEL |
| Script/estilo inline ou CDN | Não existem; CSP `script-src 'self'` + `connect-src 'none'` | `tests/security.test.js` |
| Action trocada por tag móvel | Toda `uses:` por SHA de 40 hex; `actions.lock` verificado | `tests/security.test.js` + job `lockfile` |
| Segredo commitado | Gitleaks (trava A51) + TruffleHog verificado + push protection + pre-commit | workflows |
| Console com mensagem escondida | Chromium headless real com interação completa; qualquer mensagem reprova | `scripts/console-check.mjs` + job `console` (A39) |

Nenhum vetor produziu execução de código, quebra com perda de
conteúdo ou número sem procedência na vitrine.
