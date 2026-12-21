# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/dengue-vivo/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: cards de indicador vazios/cortados na primeira tela (KPIs do recorte abriam com '—' antes do JS/sem JS)
Correção: valores do recorte padrão pré-renderizados no HTML (67.029 casos, 181,5/100 mil, 12 municípios, pico abr/2026); JS recalcula ao filtrar
Regressão: tests/design-kpis-prerender.test.js

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `6d878e7` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 03) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (dossiê epidemiológico em papel com selo vermelho) na folha de contato 03; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 62 elementos interativos, foco de teclado em A:Contexto nacional, overflow 0px, erros de console 0; tablet: HTTP 200, 62 elementos interativos, foco de teclado em A:Contexto nacional, overflow 0px, erros de console 0; mobile: HTTP 200, 62 elementos interativos, foco de teclado em A:Contexto nacional, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Auditoria especializada 2026-12-21 05:30 — AUD-02 layout visual / A149 (Frente A)

Erro medido ao vivo nas Pages: página com overflow 55 em 320px pelo code longo do formato CSV; tabela até 497px já rolava no contêiner. Correção de raiz na mesma
passada: code com overflow-wrap: anywhere e .tabela-wrap contida (max-width/min-width), mantido contêiner focável e nomeado. Sem esconder conteúdo atrás de overflow-x: hidden.

Verificação local renderizada (Chromium headless, interface servida
localmente, screenshot 320px olhado): overflowX = 0 em 320, 390, 768,
1024 e 1440px, console sem erro. Regressão nomeada pelo erro em
tests/ (regressao-overflow-320-2026-12-21). Demais auditores mantidos
conforme a base mecânica de 04:40 (166/167), sem veredito novo
inventado nesta passada focada em layout.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 design/personalidade | PASSA (mantido) | Identidade preservada; correção só de contenção responsiva. |
| AUD-02 layout visual | PASSA | Overflow 320px zerado e matriz 320/390/768/1024/1440 com overflowX = 0, screenshot olhado. |
| AUD-03 UX/navegação/responsivo | PASSA (mantido) | Conteúdo acessível sem rolagem horizontal da página; alvos de toque preservados. |
| AUD-04 acessibilidade/performance | PASSA (mantido) | Sem violação nova; contêiner rolável focável e nomeado onde há tabela larga. |
| AUD-05 front-end/console | PASSA | Console sem erro na verificação renderizada. |
| AUD-06 back-end/API/dados/segurança | PASSA (mantido) | Sem mudança de contrato, dado ou superfície. |
| AUD-07 full-stack integração | PASSA (mantido) | Fluxo principal intacto na captura local. |
| AUD-08 arsenal/referências | PASSA (mantido) | Correção segue A149 (matriz de larguras) sem molde novo. |
| AUD-09 cético independente | PASSA | Re-medição pós-correção nas 5 larguras contra o erro nomeado; nenhum culpado fora de contêiner rolável. |

Adendo AUD-04 CLS (2026-12-21): CLS local sem interceptação confirmado
desktop 0,077, tablet 0,407, mobile 0,119. Causas: aviso de origem e
KPIs de contexto vazios preenchidos pelo JS e skeleton de carregamento
no fluxo. Correção: aviso, KPIs e fonte pré-renderizados no HTML e
skeleton como overlay fixo fora do fluxo. CLS local após: 0 nos três
tamanhos (1440/768/390, rolagem até o fim). AUD-04 PASSA.
