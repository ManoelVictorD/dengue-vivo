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