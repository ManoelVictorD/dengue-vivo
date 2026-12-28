# Dengue Vivo

Dashboard vivo da dengue por município — casos, incidência, **projeção 2027 ao lado do realizado com o método escrito** (projeção nunca é fato), mapa de grade, focos e checklist de prevenção, filtros por UF/município/período e **fonte + data em cada número**.

**Demo ao vivo:** https://manoelvictord.github.io/dengue-vivo/

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baseline-desktop.png)

## A dor

Quem decide onde agir contra a dengue — gestor municipal, agente de endemias, morador — precisa responder três perguntas: onde a incidência está subindo, quando o pico costuma chegar e o que fazer antes dele. Os dados existem (SINAN, InfoDengue), mas chegam em boletim nacional, planilha de semana epidemiológica ou painel que exige treinamento. Este dashboard coloca o município no centro, com leitura simples — e sem inventar número: o que é oficial vem rotulado com fonte, o que é exemplo vem rotulado como exemplo, e o que é projeção vem com método, intervalo e o erro que o método já cometeu.

## O que é real e o que é exemplo (leia antes de citar)

| Parte | Natureza | Fonte |
|---|---|---|
| Contexto nacional (489,1 mil casos prováveis jan–out/2026, −67% vs. 2025, Wolbachia, doses de vacina) | **Real, oficial** | Ministério da Saúde, notícia de 27/11/2026, verificada em 13/12/2026 |
| Série mensal por município (12 municípios, 2023–2026) | **Dataset de exemplo** — sintético e determinístico, gerado em `src/data.mjs`, rotulado em tela | Nenhuma: não são casos reais de município nenhum |
| Projeção 2027 | **Método ingênuo transparente** sobre a série exibida, com intervalo e backtest | Conta deste projeto — não é previsão oficial |
| Focos e checklist | Orientação geral de prevenção | Alinhado ao Ministério da Saúde (27/11/2026) |

Por que exemplo na série municipal? A coleta real (API do InfoDengue ou microdados do SINAN/DATASUS) exige harmonização própria — semana epidemiológica → mês, código IBGE, população estimada do ano — que não deve ser simulada por raspagem frágil. Publicar caso municipal sem essa coleta verificada seria inventar fato de saúde pública. Em vez disso, o **pipeline está pronto**: importe na própria página (ou via `scripts/ingest.mjs`) um CSV agregado da fonte real e a mesma interface passa a mostrar dado real, com as linhas inválidas rejeitadas e contadas. Passo a passo em [docs/pipeline.md](docs/pipeline.md).

## O que o dashboard mostra

1. **Contexto nacional real**: cartões com período, fonte e link de conferência.
2. **Painel por município**: filtros UF/município/período + busca sem acento; KPIs de casos, incidência por 100 mil, municípios e mês de pico; gráfico mensal clicável; ranking por incidência (não por casos brutos) com variação vs. ano anterior.
3. **Mapa vivo**: grade de municípios na posição aproximada do país, colorida pela incidência do ano filtrado; clicar filtra o painel.
4. **Projeção 2027 vs. realizado**: total projetado com intervalo, realizado de 2026 no mesmo recorte, tabela mês a mês (base, projeção, intervalo) e **backtest** — quanto o método teria errado projetando um ano já realizado.
5. **Focos e checklist de prevenção**: 8 focos típicos de criadouro com ação prática e progresso na sessão (nada é enviado).
6. **Dados e pipeline**: fontes, importação local de CSV real, exportação do recorte em CSV/JSON.

## Método da projeção (transparente, ingênuo, auditável)

Para cada mês de 2027, no recorte filtrado:

- **base(mês)** = mediana dos casos daquele mês nos anos completos disponíveis (sazonalidade observada; ano parcial fica fora);
- **tendência** = total do último ano completo ÷ mediana dos totais anuais, **limitada a [0,5×; 1,5×]** para um ano epidêmico não explodir a projeção;
- **projeção(mês)** = base(mês) × tendência;
- **intervalo** = projeção ± desvio absoluto mediano (MAD) dos mesmos meses históricos, com piso em zero;
- sem pelo menos 2 anos completos, **não projeta** — mostra "histórico insuficiente".

Limites, sem maquiagem: não usa clima, Rt, sorotipo circulante, vacinação, Wolbachia nem nowcasting de atraso de notificação. Quem faz isso é o **InfoDengue** (Fiocruz/FGV, com apoio do Ministério da Saúde), sistema de alerta precoce que opera em todos os municípios — para decisão de vigilância, a referência é ele e a secretaria de saúde, não este dashboard. Aqui a projeção serve para comparar "se o padrão se repetir" contra o realizado, com o erro do backtest ao lado.

## Fontes (verificadas em 13/12/2026)

| Fonte | O que fornece aqui |
|---|---|
| Ministério da Saúde — notícia oficial de 27/11/2026 (Dia D) | Casos prováveis jan–out/2026 (489,1 mil), queda de 67% vs. 2025, cobertura Wolbachia (5,94 milhões em 16 municípios), doses de vacina em 2026 (mais de 5,1 milhões, 10 a 14 anos), orientação de eliminar criadouros |
| InfoDengue (Fiocruz/FGV) — página de informações | Como a fonte real funciona: casos notificados no SINAN por município, população IBGE, nowcasting, níveis de alerta; é a fonte do pipeline de importação |
| SINAN/DATASUS | Origem primária das notificações (via InfoDengue ou TABNET/microdados agregados) |

Links de conferência estão no dashboard e em `src/data.mjs`. Valor derivado (incidência, variação, projeção) é rotulado como derivado onde aparece.

## Como rodar

Site 100% estático, zero dependência de runtime, sem build e sem coleta de dados:

```bash
node scripts/serve.mjs 4173   # http://127.0.0.1:4173/
npm test                      # testes (node:test)
npm ci  # instala as devDependencies (playwright-core) do lockfile
npm run console-check         # A39: console do navegador totalmente silencioso
npm run export-data           # regenera data/ a partir de src/data.mjs
node scripts/ingest.mjs dengue.csv   # valida CSV real e grava data/importado.json
```

Requer Node.js ≥ 24.24.0 para testes/scripts. O site em si roda em qualquer navegador moderno, inclusive offline a partir dos arquivos.

## Arquitetura

- `src/data.mjs` — contexto nacional real (fonte+data obrigatórios), gerador determinístico da série de exemplo, focos do checklist.
- `src/analytics.mjs` — funções puras testáveis (incidência, filtros, agregações, ranking, projeção com intervalo, backtest, CSV/JSON com escape anti-fórmula, validação do contexto).
- `src/pipeline.mjs` — parser defensivo do CSV da fonte real (InfoDengue/SINAN agregado): teto de tamanho/linhas, UF/ano/mês/casos/população validados, duplicata rejeitada.
- `src/app.mjs` — interface (renderização só com `textContent`, zero requisição de rede; importação de CSV é leitura local).
- `data/` — CSV/JSON gerados da fonte única, para reuso em BI (Power BI, Superset, DuckDB…).
- `docs/architecture.md`, `docs/pipeline.md`, `docs/adversarial-test.md`.

Identidade visual própria: folha de campo de agente de endemias — vermelho-tijolo, areia e verde-escuro, serifada de jornal, números em mono. Sem paleta de outro projeto.

## Segurança

- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/about/7px7ooeujsxcpsa0fglz056j8/post.jsp — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor. Tipo URL, nunca credencial; a URL nunca é acessada por nós.

Reporte de vulnerabilidade: veja [SECURITY.md](SECURITY.md). Modelo de ameaças: [THREAT-MODEL.md](THREAT-MODEL.md).

## O que este projeto NÃO faz

- Não publica caso municipal como fato sem coleta verificada: a série padrão é exemplo rotulado.
- Não faz previsão epidemiológica: a projeção é referência ingênua com método e erro expostos.
- Não diagnostica, não prescreve e não substitui secretaria de saúde, InfoDengue nem atendimento médico.
- Não coleta dado de visitante, não tem back-end, não pede cadastro.

## Licença

MIT — veja [LICENSE](LICENSE). Os dados oficiais pertencem às fontes citadas; a compilação com método é aberta para reuso com atribuição.

---

Segurança da informação, LGPD, IA Aplicada, Dados, Cloud e Cybersecurity aplicados a casos e incidência de dengue por município, projeto de portfólio de Manoel Victor Duarte.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run serve
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
