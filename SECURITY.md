# Política de Segurança — Dengue Vivo

## Como reportar uma vulnerabilidade

Use o **reporte privado de vulnerabilidade** do GitHub deste repositório
(aba *Security → Report a vulnerability*):
https://github.com/ManoelVictorD/dengue-vivo/security/advisories/new

Não abra issue pública com detalhe explorável antes da correção. O
`/.well-known/security.txt` do site publicado aponta para o mesmo canal.

## Escopo

Site estático no GitHub Pages + código deste repositório. Não há
back-end, banco de dados, autenticação nem coleta de dados de visitante
— a superfície é o conteúdo publicado (integridade dos números e dos
rótulos real/exemplo/projeção), o CSV que o visitante importa
localmente e a cadeia de suprimentos do CI.

## Práticas aplicadas

- CSP estrita via `<meta>`, sem script/estilo inline, frame-buster,
  `referrer: no-referrer`, zero requisição de rede a partir da página;
- renderização só com `textContent` (sem `innerHTML` com dado);
  CSV importado é dado não confiável: parser com tetos, validação
  por campo e rejeição contada, coberto por fuzz determinístico;
- CI bloqueante: testes, `npm audit`, Gitleaks com trava de
  configuração (A51), TruffleHog com verificação de validade, Trivy,
  Semgrep + CodeQL `security-extended` (SARIF), ZAP DAST contra o site
  publicado, OSSF Scorecard, Socket, pre-commit, SBOM, `actions.lock`
  verificado, console do navegador silencioso (A39);
- Actions de terceiros fixadas por SHA completo, permissões mínimas
  por job, timeouts, `persist-credentials: false` nos checkouts;
- Dependabot (alertas + security updates), secret scanning + push
  protection, branch protection no `main` exigindo os checks do CI;
- nenhum segredo no código nem no histórico; canary de detecção do
  tipo URL plantada (nunca canary de credencial).

## Resposta a incidente

1. Confirmar e classificar o reporte (impacto no conteúdo publicado,
   nos rótulos de procedência, na cadeia de suprimentos ou em dado de
   terceiro — este projeto não guarda dado de visitante).
2. Corrigir na mesma passada, com teste que reproduz o problema.
3. Republicar e re-verificar: CI verde no HEAD, Pages respondendo,
   console silencioso, ZAP sem finding HIGH.
4. Registrar o ocorrido e a correção no CHANGELOG e, se aplicável, no
   THREAT-MODEL — sem expor detalhe explorável antes da correção estar
   no ar.
