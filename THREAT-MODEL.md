# Modelo de Ameaças — Dengue Vivo

Site estático público (GitHub Pages), sem back-end, sem autenticação,
sem coleta de dados. O ativo principal é a **integridade e a
procedência dos números** — num dashboard de saúde pública, exemplo
disfarçado de fato ou projeção disfarçada de previsão é dano real.

## Ativos

- Conteúdo publicado (números, fontes, rótulos real/exemplo/projeção)
  e sua reputação;
- Repositório e cadeia de suprimentos do CI (Actions, dependências);
- Conta do mantenedor no GitHub;
- Navegador do visitante que importa um CSV (dado não confiável).

## Ameaças e mitigações

- **Canary token (A49) PLANTADA 13/12/2026:** https://canarytokens.com/about/7px7ooeujsxcpsa0fglz056j8/post.jsp — alerta para o e-mail de monitoramento do mantenedor se acessada. Tipo URL (nunca credencial); nunca acessada por nós.

## Fora de escopo (com motivo)

- Autenticação, sessão, RLS, pagamentos, upload para servidor: não
  existem neste projeto (site estático sem dado de usuário; a
  importação de CSV é leitura local no navegador) — itens de back-end
  da baseline não se aplicam porque não há back-end.
- Headers de segurança por HTTP: o GitHub Pages não permite header
  customizado; compensação é CSP via `<meta>`, frame-buster e ausência
  total de requisição de rede a partir da página. Findings de header
  do ZAP aparecem como MEDIUM/LOW e não bloqueiam; HIGH bloqueia.
- Qualidade epidemiológica da projeção: o método é referência ingênua
  declarada; o risco tratado aqui é ele ser lido como previsão
  oficial — mitigado por rótulo, método, intervalo e backtest.

## Canary (A49)

## Cobertura por catálogo de ameaças (A57–A64) — reescrito 14/12/2026

Cobertura declarada **por catálogo e por superfície**, nunca absoluta.
Superfície real deste repo: site estático (Pages) + import/export CSV local no navegador + scripts Node de ingestão, sem backend.
Nível ASVS (A58): L1 (estático, sem login; dado importado fica no navegador). Achado mapeia ASVS+OWASP+CWE.
KEV∩inventário (A60): Dependabot/audit no CI são a detecção contínua;
alerta aberto vira correção na mesma passada, nunca exceção registrada.
SLSA (A61): sem release binária pública; SBOM/inventário e lockfiles no CI
cobrem a procedência do que é publicado. Humano (A63): callback em número
conhecido e dupla aprovação para mudança sensível; voz/vídeo/rosto não
autenticam. Resposta (A64): `INCIDENT-RESPONSE.md` (ou SECURITY.md onde
indicado) com conter/corrigir/comunicar/registrar.
Toda vulnerabilidade, ainda que improvável, entra na matriz com
prevenção/detecção/teste/evidência nomeados — ou N/A somente por
superfície inexistente, nunca por improbabilidade. Canário A49 plantado
(presença nominal neste documento/README; URL nunca acessada nem
transcrita nesta seção). Matriz de camadas de teste (A65):
`docs/MATRIZ-TESTES.md`.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente: sem backend/contas/objetos de terceiros |
| 2 | Misconfiguration/headers/CSP | aplicável | CSP `connect-src 'none'` (`index.html`), frame-buster em `src/app.mjs`, console silencioso A39 em `ci.yml`, ZAP (`zap.yml`); teste trava ausência de frame-ancestors na meta (`tests/security.test.js`) |
| 3 | Supply chain/pacote malicioso | aplicável | zero dependência de runtime; `package-lock.json` + `npm ci`, audit/Socket (`socket.yml`), Dependabot, dependency review |
| 4 | Injection | aplicável | fórmula de planilha no CSV exportado neutralizada em `analytics.celulaCsv` (`^\s*[=+\-@|]`, teste de regressão); sem SQL/shell com dado importado |
| 5 | XSS | aplicável | render só `textContent`/`createElement` (`src/app.mjs`), CSP sem inline; município importado nunca vira HTML (teste em `security.test.js`) |
| 6 | SSRF | N/A | superfície inexistente: nenhuma requisição de rede a partir da página (`connect-src 'none'`); scripts de ingestão leem arquivo local |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente: sem login/sessão/credencial |
| 8 | Phishing/deepfake IA (humano) | aplicável | exemplo sintético rotulado em tela/README/código (`src/data.mjs`), projeção com método+intervalo+backtest — não se disfarça de fato oficial |
| 9 | Segredo vazado | aplicável | sem segredo no repo; Gitleaks+TruffleHog (`secret-scan.yml`), pre-commit, canário A49 (presença nominal) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente: sem cripto/JWT próprios; transporte é o HTTPS do Pages |
| 11 | Desserialização/upload/path traversal | aplicável | import CSV local com teto de arquivo 20 MB antes da leitura e 400 mil linhas no parser (`src/pipeline.mjs`, `src/app.mjs`), validação de fronteiras com teste; sem upload para servidor |
| 12 | XXE/zip-slip | N/A | superfície inexistente: sem XML nem extração de arquivo compactado |
| 13 | Rate limit/custo/DoS | aplicável | tetos de render: ranking 200, mapa 200 blocos, select 500 opções (`src/app.mjs`), debounce de 150 ms na busca, `projetarAno` em uma passada com teste de 267 mil linhas (`tests/analytics.test.js`) |
| 14 | Prompt injection | N/A | superfície inexistente: sem LLM/agente/MCP |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente: sem MCP/tools |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente: sem MCP/memória/RAG |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente: sem LLM; CSV importado não sai do navegador |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente: sem modelo ML carregado; projeção é fórmula transparente em `analytics.projetarAno` |
| 19 | CI/CD poisoning/PPE | aplicável | Actions por SHA + `actions.lock` verificado, permissões mínimas, sem `pull_request_target` nem texto de PR/issue em `run:` (`.github/workflows/ci.yml`); detecção: zizmor/Scorecard no CI |
| 20 | Conta bot/GitHub roubada | aplicável | conta do mantenedor com passkey, branch protection, canário A49 |
| 21 | KEV sem patch | aplicável | Dependabot + audit/Socket no CI; devDependency do console-check atualizada via PR do Dependabot |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente: sem container/Kubernetes |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente: sem cloud própria; Pages estático |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente: sem firmware/IoT |
| 25 | Mobile storage/pinning | N/A | superfície inexistente: sem app mobile (web responsiva apenas) |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente: sem desktop/auto-update |
| 27 | Insider/offboarding | aplicável | mantenedor único, CODEOWNERS + branch protection |
| 28 | Físico: tela/dispositivo | aplicável | dado importado vive na sessão do navegador do visitante; risco físico é do aparelho dele |
| 29 | Privacidade/LGPD/RIPD | aplicável | LGPD: sem coleta/analytics; CSV importado é processado localmente e exportado só por ação do usuário; contexto nacional é dado público com fonte+data |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente: sem webhook/pagamento |
| 31 | Race/TOCTOU | aplicável | sem escrita compartilhada; import substitui o dataset da sessão de forma síncrona após validação completa |
| 32 | DNS takeover/email spoof | aplicável | Pages sem domínio próprio; fontes oficiais linkadas em https (`src/data.mjs`) |
| 33 | Localhost/dev server exposto | aplicável | `scripts/serve.mjs` só loopback, com host check, bloqueio de dotfiles e realpath dentro da raiz (teste de segurança) |
| 34 | Extensão editor/navegador maliciosa | aplicável | página sem recurso externo; extensão maliciosa não ganha vetor novo além do navegador do visitante |
| 35 | Malware que chama LLM/agente atacante | N/A | superfície inexistente: sem LLM/agente para malware chamar |
| 36 | Data poisoning/backdoor | aplicável | números do contexto nacional validados estruturalmente (fonte https+período) em `analytics.validarContexto`; exemplo rotulado não contamina o real |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente: sem modelo para roubar |
| 38 | Backup/ransomware/restore | aplicável | sem persistência: restore = git + `npm ci`; dado importado é do usuário, exportável em CSV/JSON |
| 39 | Log forjado/ausente | aplicável | sem log de usuário; erros de importação em tela com motivo e linha, sem vazar conteúdo do arquivo |
| 40 | Licença/acessibilidade/performance | aplicável | MIT; tabela/gráfico com texto acessível; performance com tetos da linha 13; matriz em `docs/MATRIZ-TESTES.md` |
