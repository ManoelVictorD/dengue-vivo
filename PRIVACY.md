# Privacidade — Dengue Vivo

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.
## Registro das operações (art. 37, ESP-13, 2026-12-26)

Fluxo conferido em `src/analytics.mjs`, `src/pipeline.mjs` e
`src/app.mjs`: o painel trabalha com contagem agregada por município,
sem nome, endereço ou prontuário de pessoa alguma.

| Operação | Dados | Finalidade | Base legal | Compartilhamento | Retenção e medidas |
|---|---|---|---|---|---|
| Publicar a série municipal | Casos, população, município, UF, mês e ano de fonte pública agregada | Mostrar incidência e tendência | Dado público agregado, sem titular identificado | Página pública no GitHub Pages | Série versionada no repo, com fonte e data por número |
| Importar CSV no navegador | Arquivo que a própria pessoa escolhe | Analisar a série dela na tela | Tarefa pedida pela pessoa (art. 7º, V) | Nenhum envio; leitura local | Some ao fechar a aba; limites de linhas e caracteres no parser |
| Exportar CSV ou JSON | Linhas já exibidas no painel | Levar a análise para a planilha | Tarefa pedida pela pessoa (art. 7º, V) | Arquivo gerado no aparelho | Célula com escape anti-fórmula na exportação |

Não há operação com dado pessoal identificável neste produto; se um dia
a ingestão passar a receber microdado, este registro precisa ser
reescrito antes da publicação, não depois.
