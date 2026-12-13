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

| Ameaça | Mitigação |
|---|---|
| Exemplo publicado como fato / projeção como previsão | Rótulo de exemplo em tela, README e dados (`origem: "exemplo"`); projeção com método, intervalo e backtest ao lado; teste automatizado exige o rótulo |
| Número real sem fonte na vitrine | Contexto nacional com fonte+URL+período+data obrigatórios, validação estrutural em teste/exportador |
| CSV importado hostil (XSS, fórmula, gigante, duplicado) | Parser defensivo com tetos de tamanho/linhas, validação por campo, rejeição contada; renderização só com `textContent`; fuzz determinístico (2.000 linhas hostis) |
| Injeção de fórmula no CSV exportado | Escape de célula com prefixo anti-fórmula (`=`, `+`, `-`, `@`) e aspas duplicadas, coberto por teste/fuzz |
| Adulteração do conteúdo publicado | Branch protection com checks obrigatórios, Actions fixadas por SHA + `actions.lock`, deploy só via workflow do `main` |
| Clickjacking / framing do dashboard | Frame-buster em JS (Pages não permite header `frame-ancestors`; diretiva fora da meta para manter o console silencioso) |
| Segredo vazado no repo ou no histórico | Gitleaks com trava de configuração (A51) + TruffleHog com verificação de validade + secret scanning/push protection + pre-commit |
| Dependência ou Action comprometida | SHA pin + lockfile verificado, Dependabot, Socket (comportamento), Trivy, `npm audit`, dependency review em PR, permissões mínimas e timeouts por job |
| Sondagem silenciosa do repositório | Canary de detecção do tipo URL (A49) plantada no README — alerta se acessada; nunca canary de credencial |
| Site fora do ar sem ninguém saber | Monitoramento horário de uptime com issue de alerta (A28), ZAP semanal contra o site publicado |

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

Criação tentada em 13/12/2026 pelo método do lote (POST ao endpoint
`generate` do canarytokens.org, tipo web): 1 tentativa, a requisição
travou neste ambiente (sessão reiniciou durante a chamada) e nenhum
token foi retornado — evidência no log do lote 13/12. A URL canary
será plantada no README e aqui assim que o token existir; nenhuma
URL falsa ocupa o lugar, e nenhuma URL canary foi acessada.
