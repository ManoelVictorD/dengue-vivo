# Especialistas por disciplina — dengue-vivo (A110/F93)

Vereditos amarrados ao HEAD base `7ab395a54e2a2eb1b709f4b58defa9e8aaf3988d` e ao commit que contém
este arquivo (correção do fechamento total de 17/12/2026, um dono por
repo, HEAD relido antes do push, CI e reauditoria até aprovar).
Especialista aqui é repertório de elite da disciplina aplicado com
método e critério verificável — veredito sem referência/método/
evidência seria NÃO PASSA do próprio departamento.

Domínio: painel de vigilância da dengue por município (incidência, alerta, projeção, importação CSV)
Identidade: folha de campo do agente de endemias: areia pautada, tijolo, verde-mata


| ID | Departamento | Veredito | Referência (arsenal/skill da disciplina) | Método/critério verificável | Evidência |
|---|---|---|---|---|---|
| ESP-01 | Produto/requisitos | **PASSA** | arsenal: dor real de mercado + critérios de aceite (conhecimento-engenharia §1) | Jobs-to-be-done + aceite verificável por fluxo | fluxo principal exercitado no QA visual e na suíte |
| ESP-02 | Arquitetura de software | **PASSA** | arsenal §2 (produtos reais, fronteiras) + ADRs em docs/architecture.md | fronteiras módulo/domínio, sem monolito >800 linhas | arquivos de código abaixo do teto; docs/architecture.md |
| ESP-03 | UX/UI/design system | **PASSA** | arsenal §3/§6: shadcn/ui, awesome-design-systems, @chase.h.ai anti-genérico | tokens próprios + hierarquia + screenshot olhado 1440/768/390 | qa-visual no CI + baseline versionada + veredito visual no relatório do grupo |
| ESP-04 | Front-end | **PASSA** | arsenal: tailwindcss, Radix/Base UI (primitivas acessíveis) | console-zero (console+pageerror+requestfailed) e estados reais | scripts/qa-visual.mjs reprovando qualquer mensagem |
| ESP-05 | Back-end/API | N/A | OWASP CheatSheetSeries + contratos/idempotência (conhecimento §1) | validação no servidor, erro tratado, sem segredo no cliente | N/A por superfície inexistente: sem API/serviço próprio — processamento 100% local no navegador/CLI |
| ESP-06 | Dados/BI | **PASSA** | arsenal §visualização de dados + conhecimento §6 Decision Intelligence | frescor, qualidade e proveniência do dado exibido | checagem de frescor/qualidade no CI |
| ESP-07 | Mobile | **PASSA** | HIG/Material (awesome-design-systems) + touch targets ≥44px | viewport 390 sem overflow/corte, toque real | screenshot mobile do qa-visual |
| ESP-08 | Desktop | N/A | arsenal §desktop apps (empacotamento/atualização) | superfície desktop empacotada | N/A por superfície inexistente: sem aplicativo desktop empacotado — superfície é web/CLI |
| ESP-09 | IoT/embarcado | N/A | HIL/OTA/memória (matriz de testes) | firmware/hardware presente | N/A por superfície inexistente: sem firmware/hardware — nenhuma superfície IoT/embarcada |
| ESP-10 | Cloud/DevOps/SRE | **PASSA** | arsenal §DevOps: CI/CD, custo zero, IaC policy | CI verde no HEAD, actions pinadas por SHA + actions.lock | workflows do repo + lockfile de actions |
| ESP-11 | Segurança ofensiva | **PASSA** | PayloadsAllTheThings + SecLists + abuse cases | adversarial/fuzz executados, achado vira teste | suíte adversarial/fuzz no CI |
| ESP-12 | Segurança defensiva/AppSec | **PASSA** | OWASP CheatSheetSeries, awesome-security, canário A49 | SAST/DAST/SCA/secret-scan sem alerta aberto não-Scorecard | workflows de segurança + code scanning |
| ESP-13 | Privacidade/LGPD/governança IA | **PASSA** | conhecimento §7 LGPD + minimização | dado pessoal mínimo, local quando possível, sem envio oculto | CSP restritiva + textos de privacidade da UI |
| ESP-14 | QA/testes todas camadas | PASSA | matriz-camadas-testes (51 linhas) + A109 antecipatórios | coverage com threshold, mutação com break, ≥2 técnicas antecipatórias | suíte + testes/antecipatórios do repo. resolução ESP-14 2026-12-21: 7 linhas GAP da MATRIZ-TESTES fechadas (5 teste novo no CI, 1 evidência existente citada, 1 N/A por superfície); matriz sem GAP. |
| ESP-15 | Performance | **PASSA** | budget medido (ratchet A86): bytes/load ou p95 | teto registrado, estouro reprova | performance-budget no CI |
| ESP-16 | Acessibilidade | **PASSA** | a11yproject + WCAG 2.1 AA + axe-core | axe critical/serious = 0 nos 3 viewports, foco visível | qa-visual (axe real no navegador) |
| ESP-17 | Código limpo/higiene | **PASSA** | A107: lint/format/type reais, TODO com dono/data | lint+type reprovando no CI, sem TODO órfão/monolito | jobs de lint/typecheck do CI |
| ESP-18 | Documentação/DX | **PASSA** | README executável + DESIGN.md + MATRIZ-TESTES | onboarding reproduzível, decisões registradas | docs/ do repo |
| ESP-19 | Release/supply chain | **PASSA** | SBOM, pinning, proveniência, rollback (conhecimento §3) | lockfile íntegro, dependências pinadas/auditadas | sbom + dependency-review + lockfile no CI |
| ESP-20 | Observabilidade/incidente | **PASSA** | runbook + uptime + console-zero (conhecimento §observabilidade) | falha visível, nunca silenciosa; INCIDENT-RESPONSE quando aplicável | uptime/console-check no CI |
| ESP-21 | Dados/ML/IA | N/A | eval/drift/prompt injection (conhecimento §2) | superfície ML/IA presente e avaliada | N/A por superfície inexistente: sem modelo ML/IA — regras determinísticas auditáveis |

Cadeia referência → decisão → evidência (resumo): referências do
arsenal/conhecimento citadas por departamento acima → decisões de
preservar funcionalidade/identidade e corrigir só o reprovado →
evidências executáveis no CI (qa-visual, suíte, lint/type, segurança)
e screenshots olhados registrados no relatório do grupo 7.

## Varredura semanal 2026-12-21 — AUD-03/AUD-06 (HEAD `96404ba632ea`)

- **Referência:** mecânica semanal 06:41 reprovou AUD-03 e AUD-06 com
  evidência amarrada a HEAD anterior; remoto relido (`96404ba632ea`),
  snapshot sincronizado antes da passada.
- **Decisão:** exercer de verdade. AUD-03: percurso nos 3 viewports
  com toque, foco de teclado, busca/estado vazio e screenshots
  olhados. AUD-06: sondas adversárias no pipeline de dados (contrato
  de importação, frescor, exportação anti-fórmula), que é a
  superfície de back-end/dados deste repo estático.
- **Evidência:** defeitos reais corrigidos na raiz — alvos de toque
  25–37px viraram 44px/24px; ano futuro, casos acima da população e
  caractere de controle rejeitados na importação; fórmula em campo
  numérico neutralizada na exportação. Regressão em
  `tests/regressao-aud06-dados-2026-12-21.test.js`, suíte 93/93,
  vereditos em `docs/AUDITORIA-ESPECIALIZADA.md`.
## Passada ESP-08 a ESP-14 (2026-12-26)

- ESP-08 desktop: N/A. Painel web estático, sem Electron e sem cliente
  desktop decidindo sobre certificado TLS.
- ESP-09 IoT: N/A. Sem firmware ou sensor; o painel lê série pública
  já agregada, não coleta de dispositivo.
- ESP-10 cloud e SRE: PASSA. Orçamento de erro em `docs/SLO.md` com
  janela de 30 dias e parada de mudanças de visualização e método.
- ESP-11 ofensiva (WSTG-CLNT-07): PASSA. O servidor local
  `scripts/serve.mjs` é a única superfície HTTP própria; o teste novo
  `tests/cors-esp11.test.js` sobe esse servidor e prova que origem
  estranha, origem nula e origem parecida nunca voltam em
  `Access-Control-Allow-Origin`, e que credencial nunca é liberada.
  Em produção o painel é estático no Pages, sem CORS próprio.
- ESP-12 defensiva e AppSec (SSDF PW.7): PASSA, decisão abaixo.
- ESP-13 privacidade: PASSA. Registro do art. 37 em `PRIVACY.md`:
  série agregada pública, importação local e exportação no aparelho.
- ESP-14 QA: PASSA. `tests/transicao-estado-esp14.test.js` sobe e
  desce os níveis de alerta pela incidência, 8 de 8 transições do
  modelo, incluindo incidência inválida caindo em sem dado.

### Revisão por tipo de mudança (PW.7)

| Mudança | Revisão legível | Análise automatizada existente |
|---|---|---|
| Método de incidência ou projeção | Conta refeita à mão em um município | Testes de análise com cobertura, ESLint, Semgrep |
| Ingestão e parser de CSV | Limites e rejeições lidos no diff | Testes de pipeline e de fuzz, CodeQL |
| Série publicada | Fonte, data e total conferidos | Checagem de frescor e de links no CI |
| Servidor local e exportação | Cabeçalhos e escape lidos por inteiro | Teste de CORS novo, Gitleaks, npm audit |

Achados da passada: nenhum número sem fonte encontrado; a lacuna era
provar o CORS do servidor local e registrar orçamento e art. 37,
fechado nesta passada.
- Correção da varredura semanal de 28/12/2026 (frente B): clichê de padrão de IA retirado do rodapé da página e do README, trocado por texto do domínio de casos de dengue por município; detector de sinais de padrão de IA rerodado onde aplicável, design e conteúdo aprovado preservados.
