# SLO e recuperação — Dengue Vivo

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.
## Orçamento de erro do painel (ESP-10, 2026-12-26)

O serviço aqui é o número certo na tela: incidência por 100 mil,
projeção rotulada como projeção e fonte com data em cada valor. Página
no ar com dado velho apresentado como atual consome orçamento igual a
queda. SLO: 99% em janela móvel de 30 dias sobre disponibilidade do
Pages, frescor da série publicada e suíte de análise verde; orçamento
de 1%. O mantenedor apura no fechamento de cada ingestão e registra o
consumo junto da data da série.

Se o orçamento estourar, param as mudanças de visualização e de
método: nenhum gráfico novo, nenhum ajuste de projeção e nenhuma troca
de limiar de alerta até a janela se recuperar. Só entram correção
urgente nomeada (número errado, fonte quebrada, projeção sem rótulo) e
correção de segurança. A retomada é decidida pelo mantenedor com a
apuração escrita neste arquivo.
