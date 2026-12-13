# Pipeline para a fonte real (InfoDengue / SINAN)

A série municipal padrão do Dengue Vivo é **dataset de exemplo
rotulado**. Este documento é o passo a passo para substituí-la por
dado real verificado, sem mudar a interface.

## Formato de entrada

CSV (separador `;` ou `,`), uma linha por município/mês:

```
municipio;uf;ano;mes;casos;populacao
Belo Horizonte;MG;2026;3;1234;2310000
```

- `casos`: casos prováveis/notificados no mês (declare a definição
  usada na coleta — provável ≠ confirmado laboratorial);
- `populacao`: estimativa IBGE do município para o ano da linha;
- duplicata município/ano/mês é rejeitada; linha inválida é contada
  com motivo, nunca vira zero.

## Coleta — InfoDengue (caminho recomendado)

O InfoDengue (Fiocruz/FGV, com apoio do Ministério da Saúde) publica
casos notificados no SINAN por município e semana epidemiológica,
com população IBGE e correção de atraso (nowcasting), via API pública
do projeto — descrição e acesso em
https://info.dengue.mat.br/informacoes/ (verificado em 13/12/2026).

1. Baixar da API os municípios/anos desejados (doença: dengue).
2. Agregar semana epidemiológica → mês (mês da semana, documentando
   a regra de borda escolhida).
3. Juntar a população IBGE do ano correspondente.
4. Exportar no formato acima e registrar: data da coleta, definição
   de caso (notificado/provável/estimado nowcasting) e versão da API.

## Coleta — SINAN/DATASUS (alternativa primária)

Via TABNET ou microdados do SINAN: casos prováveis de dengue por
município de residência e mês de primeiros sintomas, população IBGE
do ano. Registrar data da extração e filtros usados — a base do SINAN
é revisada e números mudam entre extrações.

## Validação e uso

```bash
node scripts/ingest.mjs dengue-real.csv   # valida e grava data/importado.json
```

Ou importe o mesmo CSV na própria página do dashboard (leitura local,
nada é enviado). Para publicar uma edição com dado real, substitua o
gerador de exemplo em `src/data.mjs` pelos dados coletados mantendo
`origem` com a fonte e a data da coleta, atualize o README e rode
`npm run export-data` + `npm test`.

## Cuidados

- Não misturar definição de caso entre anos sem declarar.
- Ano parcial (ex.: 2026 até outubro) não entra como ano completo na
  projeção — o método já exclui ano sem 12 meses.
- Incidência usa a população da linha; população desatualizada
  distorce município pequeno.
