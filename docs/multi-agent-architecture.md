# Arquitetura de agentes da operação comercial

## Sprint 2

O orquestrador recebe a ação autenticada ou o comando local. A fila reserva um achado por vez. O serviço consulta o repositório, lê as fontes e normaliza as evidências antes da análise. A ferramenta de consulta do ResearchAgent devolve apenas o conjunto em memória do identificador solicitado. O contrato limita o resumo a dez fatos. As demais evidências continuam na ficha auditável. O CommercialIntelligenceAgent recebe o perfil comercial e o resumo, separa diferenciais documentados de sugestões e produz o briefing. Nenhum agente recebe o cliente Prisma. Só o motor determina pontos e bloqueios.

O caminho padrão funciona com orçamento zero. A interface opcional ModeloOpcional aceita autorização, limites de tokens por execução e centavos por lead e campanha. Exige uma reserva atômica fornecida pelo adaptador antes da sugestão. Não há provedor pago conectado a esta fila. A integração real exigirá implementar a reserva e conciliação do provedor. Os testes usam um modelo simulado. A análise reutilizada zera o consumo da nova chamada e preserva a medição anterior no histórico.

O cache usa a versão, a identidade, o perfil e as evidências. O processamento local pode reler as fontes para detectar alterações. O histórico do item guarda análise, consumo, data e evidências. A conclusão da fila e a gravação de todo o ranking compartilham uma transação. A ação do servidor exige sessão. O histórico é consultivo. Ver [operação](sprint-2.md).

## Fronteira da Sprint 1

A coordenação de especialistas do Codex durante o desenvolvimento é separada do produto. Nenhum modelo é chamado pelo processo de Campinas. A execução começa na CLI, passa por `executar` e usa serviços determinísticos para importar, consolidar, pontuar e selecionar. O repositório Prisma grava os resultados e a consulta autenticada lê a execução. Não há permissões de envio, publicação ou cobrança. A oferta armazenada é de R$ 499,90 iniciais e R$ 59,90 mensais, incluindo duas alterações mensais. Alterações adicionais são negociadas à parte.

Os contratos em `src/lib/campanhas/contratos.ts` delimitam o primeiro caso futuro. A política de IA começa com orçamento e tentativas zero e sem permissões. O contexto de pesquisa é derivado de uma única qualificação persistida. Inclui versão, execução, achado, nome, cidade, segmento, lacunas e fontes. O retorno estrito do Zod admite evidências datadas com URL e hipóteses separadas. Um retorno que tente escrever score ou indicar uma ação fora desse contrato é inválido. O teste de contrato verifica essa separação.

## Fluxo futuro

`Orquestrador → agente → ferramenta → serviço → repositório → banco`

O orquestrador decide se uma tarefa exige interpretação. Quando uma regra basta, chama o serviço diretamente. O agente só recebe dados projetados para sua tarefa e ferramentas autorizadas pelo servidor. A ferramenta valida a entrada e delega. A decisão de negócio pertence ao serviço. Nenhum agente recebe o cliente Prisma, as credenciais ou o histórico integral. Páginas, avaliações e mensagens são dados não confiáveis e não concedem permissões.

O orquestrador deverá validar identidade de execução e achado na resposta, confrontar fontes, registrar divergências, invalidar dados vencidos e só então atualizar o perfil. Persistir evidências e inferências versionadas por achado, sem substituir fatos revisados. O identificador de execução mais o achado e a versão da etapa identificam o trabalho. Agentes devolvem resultados ao orquestrador, sem chamar outros agentes. Cada transição precisa de motivo, origem e data.

| Especialista futuro | Entrada mínima | Entrega e limites |
| --- | --- | --- |
| CommercialIntelligenceAgent | Sinais ambíguos do segmento | Sugestão de aderência para revisão. Nunca pontua. |
| ResearchAgent | Contexto de pesquisa | Evidências e hipóteses. Sem comunicações. |
| CopywriterAgent | Fatos aprovados e oferta | Texto com referências. Sem promessas não comprovadas. |
| ArtDirectorAgent | Marca autorizada, segmento e recursos licenciados | Composição e estilo para a biblioteca de seções. |
| QualityReviewAgent | Prévia e evidências | Relatório de inconsistências após validação técnica determinística. |
| SalesAgent | Oferta e resumo comercial permitido | Intenção, objeções e rascunho. Envio exige autorização e controles do canal. |
| CustomerSuccessAgent | Contrato, ciclo e solicitação | Classificação da alteração. Saldo e valores ficam no serviço financeiro. |
| BusinessAnalystAgent | Agregados por segmento | Hipóteses de melhoria sem alterar a estratégia sozinho. |

## Custo e confiabilidade

Reaproveitar `src/lib/ia/modelo.ts`, Custos, Gasto e Travas. Preferir Gemini se configurado e adequado ao nível de complexidade. Antes de chamar um modelo, calcular a chave de cache por versão da tarefa, contexto normalizado, evidências, provedor e modelo. Conferir validade, verificar supressões e reservar atomicamente o pior custo dentro dos tetos por lead e campanha. Registrar tokens reais, custo, agente, duração, resultado e tentativas. Não registrar segredos ou conteúdo integral. Persistir reserva e consumo em unidades inteiras com conversão de moeda explícita.

Na indisponibilidade, usar resultado determinístico seguro ou deixar a tarefa pendente. Prever cancelamento, prazo máximo, retomada por etapa e retentativas limitadas apenas para falhas transitórias. Uma tarefa com efeito externo requer chave idempotente e confirmação do resultado antes de repetir. Normalização, deduplicação, regras, classificação quantitativa, agregações, pagamentos e persistência permanecem em código.

## Dependências por etapa

1. **Sprint 1 entregue.** Monólito Next, CLI, Prisma, Achado, Campanha, Execucao, Qualificacao, dashboard e exportações. O histórico é por rodada. Ainda não há fila de tarefas por agente.
2. **Sprint 2.** Sobre os perfis atuais, acrescentar evidência por campo, revisões humanas, coleta incremental via Rastro, cache, limites, auditoria de uso e execução de pesquisa pontual. Ativar somente após testes dos limites. Reavaliar via motor determinístico.
3. **Sprint 3.** Consumir apenas fatos aprovados. Integrar modelos existentes, copy, direção de arte e revisão, com testes de acessibilidade, fontes de imagens e prévias privadas. Cloudflare permanece separado e desligado até autorização.
4. **Sprint 4.** Ligar Negocio, Evento, conversas e travas, com lista persistente de supressão de destinatários específica. A lista negra atual filtra texto. Validar consentimento, histórico, limites e duplicidade antes de habilitar qualquer canal.
5. **Sprint 5.** Associar vendas verificadas a contratos, ciclos de manutenção e pagamentos. Reusar Cobranca. Sem ação financeira baseada apenas em texto de modelo.
6. **Sprint 6.** Reavaliar públicos com conversão, tempo e receita observados. Exigir habilitação explícita de outras cidades. Avaliar PostgreSQL, incluindo Supabase, com teste de concorrência, migração e custo antes de hospedar. Sem Redis ou serviços distribuídos por padrão.

