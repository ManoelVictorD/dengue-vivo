# Runbook de operação: Dengue Vivo

Procedimento de operação derivado do README, dos workflows em
`.github/workflows/` e de `docs/ROLLBACK.md` e `docs/SLO.md` deste
repositório. Sem endpoint, contato ou etapa inventados: o que não
existe aqui não está neste roteiro.

## Escopo

Dashboard da dengue por município com casos, incidência, projeção 2027 ao lado do realizado com o metodo escrito, mapa de grade, focos e checklist de prevenção, com fonte e data em cada número. A série mensal por município é dataset de exemplo rotulado e a projeção nunca é fato, conforme o README.

## Subida local

- `npm ci --ignore-scripts` e `npm run serve` servem o painel em
  `http://127.0.0.1:4173/` (equivalente a `node scripts/serve.mjs 4173`).
- Verificação: `npm test` e `npm run console-check`;
  `npm run export-data` regenera `data/` a partir de `src/data.mjs`.

## Publicação

- Push na `main` dispara `.github/workflows/pages.yml` (Deploy GitHub
  Pages), publicando https://manoelvictord.github.io/dengue-vivo/ .
- Release sai por tag no padrão `v*.*.*`, pelo workflow `release.yml`.

## Saúde e verificação

- `uptime.yml` roda de hora em hora (cron `0 * * * *`) contra a demo
  publicada; `docs/SLO.md` fixa orçamento de erro mensal de 1% das
  verificações de uptime.
- Saúde do dado: número real sempre com fonte e data visíveis, série
  de exemplo rotulada como exemplo e projeção com metodo e erro
  expostos; nivel de incidência em texto e borda, nunca só na cor do
  selo ou do bloco do mapa.

## Incidente

- Exemplo apresentado como fato, projeção citada como previsao oficial ou número sem fonte e data e o incidente grave: rotule ou retire na mesma passada, corrija a geração em `src/data.mjs` com teste e republique pelo fluxo normal.
- Registre o que foi observado, o commit em produção e o horário
  antes de corrigir; correção entra pelo fluxo normal, com CI verde,
  nunca por edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md` e o roteiro de
  `INCIDENT-RESPONSE.md` quando ele existir na raiz.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela (no Pages, redeploy do commit da tag; em
  serviço ou binário, a imagem ou o instalador da release), sem tocar
  dado do usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois da restauração: página ou serviço abrindo, console
  limpo e suíte verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona deste repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo de resposta que não esteja em
  `SUPPORT.md` ou `docs/SLO.md`.
