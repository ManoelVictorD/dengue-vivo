# Produto: Dengue Vivo

Dashboard vivo da dengue por município: casos, incidência, projeção 2027 vs. realizado com método transparente, mapa, focos e checklist de prevenção. Contexto nacional real do Ministério da Saúde; série municipal de exemplo rotulada com pipeline pronto para InfoDengue/SINAN. Site estático, zero dependência de runtime.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## Árvore de oportunidade e solução (OST, A131)

North Star registrada nesta seção: consultas em que gestor, agente ou morador identifica onde a incidência sobe, quando o pico costuma vir e o que fazer antes dele, com fonte em cada número. É definição registrada a partir da dor e das funcionalidades reais deste repositório, sem telemetria afirmada e sem número de uso inventado.

Resultado buscado, ligado à North Star: A decisão de prevenção sai do boletim genérico e vai para o município, sem número inventado e com projeção rotulada como método, não como fato.

Oportunidades, a partir da dor real:

1. Dado de dengue existe em SINAN e InfoDengue, mas chega em boletim nacional ou planilha que exige treinamento.
2. Gestor e morador precisam saber onde a incidência sobe e quando o pico chega para agir antes.
3. Projeção sem método e sem erro histórico vira fato na cabeça de quem decide.

Soluções comparadas:

| Solução | Veredito | Motivo |
|---|---|---|
| Dashboard por município com contexto nacional real, série de exemplo rotulada, projeção com backtest, mapa, focos e pipeline de importação (adotada) | Adotada | Entrega leitura municipal hoje e caminho honesto para dado real, sem fingir coleta que não houve. |
| Raspagem frágil de boletins para fingir série municipal real | Descartada | Harmonização de semana epidemiológica, código IBGE e população exige coleta verificada; raspar inventaria fato de saúde pública. |
| Mapa nacional de calor sem recorte municipal | Descartada | Bonito e inútil para decidir onde a equipe de endemias vai amanhã. |
| Alerta automático por mensagem a moradores de área de risco | Adiada | Depende de dado real contínuo e de canal oficial da vigilância; sem isso, alarmaria com exemplo. |

Teste de suposição: Suposição: mostrar o backtest ao lado da projeção evita que ela seja citada como previsão oficial. Teste: pedir a usuários que expliquem o número de 2027 depois de usar o painel. Limiar declarado como hipótese: pelo menos 8 em 10 dizem que é projeção por método simples sobre a série exibida, e nenhum a atribui ao Ministério da Saúde. Abaixo disso, o rótulo da projeção é reforçado em toda a tela.

## Classificação de Kano (A158)

Origem declarada: hipótese registrada a partir do README e das funcionalidades reais do repositório, sem amostra de clientes e sem coeficiente de satisfação ou de insatisfação inventado. Coeficiente só entra quando houver o par de perguntas funcional e disfuncional aplicado a amostra real. Regra: funcionalidade Obrigatória incompleta reprova o lançamento; Indiferente ou Reversa não entram sem justificativa registrada.

| Funcionalidade | Classe de Kano | Justificativa |
|---|---|---|
| Fonte e data em cada número, com real, exemplo e projeção rotulados | Obrigatória | Saúde pública sem procedência vira boato com gráfico. |
| Projeção com método escrito, intervalo e backtest | Obrigatória | Sem erro histórico ao lado, projeção é tomada como fato. |
| Recusa de projetar com histórico insuficiente | Obrigatória | Projetar sem base mínima inventa precisão. |
| Ranking por incidência por 100 mil, e não por casos brutos | Unidimensional | Comparação justa entre municípios melhora proporcionalmente à correção do denominador. |
| Filtros por UF, município e período com busca sem acento | Unidimensional | Chegar rápido ao município certo aumenta o uso na rotina da vigilância. |
| Importação local de CSV real pelo pipeline documentado | Atrativa | A mesma interface passa a mostrar dado real sem reescrever o painel. |
| Checklist de focos com progresso na sessão | Atrativa | Liga o número à ação de prevenção na mesma visita. |
| Animação decorativa do mosquito na abertura | Indiferente | Não muda leitura de incidência nem prevenção. |
| Publicar série de exemplo como se fosse caso real do município | Reversa | Inventar fato de saúde pública destrói a confiança e pode desviar recurso. |
