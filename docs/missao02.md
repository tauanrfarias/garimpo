# Missão 02 · Mapa operacional e resultados de 21/12/2026

## Estado inicial e escopo

O projeto já tinha a campanha, o CRM, modelos, simulação da RG, disparos bloqueados, integração Pages, regras de oferta e cobrança. Havia alterações locais e um _headers da RG preparado para commit. A base SQLite validada continha a campanha de 175 empresas e 8 elegíveis. Os três nomes escolhidos foram conferidos por identidade e decisão, inclusive o empate de 80 pontos. Sem divergência de score. Nenhum processo Node foi detectado na consulta inicial. Apenas .env.example e tabela Config vazia. Sem usuário local configurado. Backup em dados/pre-m02.db. A base de trabalho dos ensaios foi dados/m02.db e o painel usou cópia descartável com operador de teste. Nenhuma venda, envio ou publicação real.

## Inventário e intervenções

| Módulo | Classificação e evidência |
| --- | --- |
| SQLite e Prisma | Funcional. Integridade OK, cliente gerado, schema validado e aplicado. PostgreSQL sem ensaio. |
| Next, autenticação, campanhas e comercial | Funcional em cópia. Build e navegação no Chrome. Visitante anônimo redirecionado para login nas três páginas. |
| Rastro, oportunidades, importação | Importação funcional em dry-run. Busca remota não executada. Nenhuma coleta nova em massa. |
| Qualificação, orquestração e fila | Funcional. Identidade, corte, ranking, histórico, retomada e cache. Adicionados cancelamento após pausa e tentativas configuráveis de 1 a 5. |
| ResearchAgent e CommercialIntelligenceAgent | Determinísticos disponíveis. Uma análise idêntica é atendida pelo cache. Pesquisa web ao vivo não integrada ao botão. |
| Gerador e QA | Funcional para os três perfis. Reuso de modelos.ts, contratos da campanha e revisão do pacote. As ilustrações SVG são autorais, sem fotos reais, logotipos oficiais ou depoimentos. |
| CRM e memória | Parcial. Sessão, etapas e negociação simuladas. O ensaio financeiro usa CRM em memória. Painel exibe artefatos locais separados dos negócios reais. |
| Agendamento | Parcial. Cálculo de janela e cancelamento testados. Sem trabalhador persistente de follow-up. |
| WhatsApp e voz | Sem configuração. Contratos de consentimento, janela, assinatura e deduplicação testados. Transporte comercial bloqueado. Voz não exercitada. |
| Cloudflare Pages | Adaptador executado em SIMULATION. Quatro IDs e URLs .invalid distintos. Testados bloqueio sem aprovação, renovação, remoção, republicação, histórico e rejeição de prévia expirada. Access remoto, expiração automática e exclusão remota sem homologação. |
| Mercado Pago | Parcial. Checkout Pro, Pix, webhook, busca, idempotência e atualização simulada por mocks. Corrigida a conferência de moeda e valor em dois caminhos. Sem sandbox externo. Recorrência e cancelamento de assinatura pendentes. |
| IA, custos e logs | Parcial. Testes locais com provedor simulado, cache e log estruturado. Sem modelo pago conectado. Limites de chamadas por processo. Ver [custos](custos02.md). |
| Integrações periféricas | E-mail, comunidade, outros checkouts, transcrição e publicação legada não homologados nesta missão. |
| Redundância | Geração repetida do mesmo HTML e rascunhos idênticos agora admitem cache. A reprodução explícita força a renderização para conferir o resultado. |

## Fluxo e comandos

Node 24, Next 16, React, Prisma 7, SQLite, Zod e TSX do Rastro. Execute na raiz garimpo-main. Os scripts TS abaixo usam o prefixo `node servicos/rastro/node_modules/tsx/dist/cli.mjs`.

1. `npm run db`, `npm run campinas -- --dry-run`, `npm run enriquecer -- estado`. Para atualização, consulte [Sprint 2](sprint-2.md).
2. `scripts/produzir.ts` usa o snapshot privado cmxxf7ge900018of6xwy1zn83. Confirme os dados antes de reutilizar em outra campanha. O perfil é selecionado pelo ID do achado. Contratos de pesquisa e Zod validam briefing, design e copy. O gerador monta HTML estático por código. A chave considera briefing e fontes do renderizador. Não há expiração automática dos fatos. Use `scripts/produzir.ts --reproduzir bianchi` para repetir um único build a partir do briefing.
3. `node scripts/qa02.mjs` requer Chrome, Playwright do Rastro e `npm install --prefix dados/qa02 --no-save --ignore-scripts axe-core`. O script usa origem local interceptada sem acesso à internet. Aceita slugs individuais. Verifica links e destinos, imagens, CTA, navegação, metadados, erros, overflow e axe WCAG A/AA em 1440, 768, 390 e 320 px. A RG exigiu servir caminhos absolutos na raiz. O primeiro teste via arquivo falhou e foi corrigido no ensaio. As novas páginas não têm formulários. Na RG testou-se o campo de bairro. Não foram feitas chamadas ou envios, nem verificada a disponibilidade externa de todo link. O hash de QA das novas páginas pressupõe um único index.html. A revisão visual independente aprovou todos os pares de capturas.
4. `scripts/vendas02.ts` simula as conversas e o financeiro. Os históricos locais usam links fictícios e consentimento simulado. A oferta começa em R$ 499,90 mais R$ 59,90 mensais e duas alterações. Não há aceite real.
5. `scripts/benchmark02.ts` usa os três briefings e valida cada HTML por hash. Para o ensaio de infraestrutura, só com cópia local m02.db, configure DATABASE_URL como file:./dados/m02.db e NODE_OPTIONS como --conditions=react-server. Execute `scripts/operacao02.ts` para Pages e `scripts/operacao02.ts --escala` para a fila. Não usar produção. Os IDs de teste são novos a cada ensaio.
6. `npm test`, `npm run typecheck`, `npm run build`, `npm run start`. Acesse /comercial após instalação e login. Artefatos ficam em dados/missao02 por slug. Apenas dist é candidato a publicação. Dados e relatórios privados permanecem fora do Git.

## Eficiência observada

| Perfil | Render inicial em ms | Segunda passagem em ms | QA em ms | Mediana render / validar cache em memória, ms |
| --- | ---: | ---: | ---: | ---: |
| Bianchi | 50,71 | 21,82 | 5536 | 0,350 / 0,110 |
| Mil Sol | 3,63 | 12,55 | 3287 | 0,261 / 0,070 |
| Excellence | 4,10 | 10,35 | 3202 | 0,277 / 0,087 |

A primeira passagem inclui inicialização e leitura de fontes locais. O tempo de pesquisa humana ou de desenvolvimento não integra esses valores. O total local de 58,4 contra 44,7 ms é uma amostra única, com regressão individual em duas páginas. No microbenchmark, dez aquecimentos e cem repetições alternadas por cenário mediram validação de briefing e hash com ou sem renderizar, excluindo disco, busca e QA. Todos os hashes coincidiram. O build Next registrou 9,1 s de compilação e 33,1 s de TypeScript. Faltou série histórica equivalente para medir mudança no build.

O teste de rascunhos com dez entradas e duas repetições caiu de dez para oito requisições simuladas. Isso representa 20% menos chamadas no cenário sintético. Não há medição de economia financeira ou tokens de provedor. As três páginas usaram zero chamadas de modelo, zero tokens da aplicação e R$ 0 de API. Uso do Codex, pesquisa assistida, tempo humano, energia, hospedagem e custos de desenvolvimento ficam fora da conta. Não se demonstrou redução de 30% a 50% em tokens.

## Ensaio de escala

Vinte IDs reais em cópia SQLite, sem gerar sites. Duas reservas concorrentes distintas, cancelamento e rejeição de retorno tardio. Dois lotes de 20 com 20 acertos de cache cada, 21 tentativas com uma falha injetada e recuperada em 1,578 s, depois 20 em 1,152 s. A deduplicação preservou 20 resultados isolados. Não é ensaio de carga distribuída. Os limites do modelo foram testados à parte.

| Leads | API determinística | Tempo linear estimado de fila quente |
| ---: | ---: | ---: |
| 20 | R$ 0 | 1,15 s |
| 50 | R$ 0 | 2,88 s |
| 100 | R$ 0 | 5,76 s |
| 500 | R$ 0 | 28,80 s |

Hipótese de 57,6 ms por item em cache, sem falhas ou rede. Não inclui criação de landings ou coleta. Sem telemetria paga, o custo de uma estratégia com modelos permanece desconhecido.

## Mudanças e pendências

- Produção e painel em src/lib/comercial/producao.ts, scripts/produzir.ts, scripts/qa02.mjs, scripts/benchmark02.ts, src/app/(painel)/comercial/{page,missao}.tsx e rota local autenticada.
- Operação em scripts/operacao02.ts, src/lib/campanhas/{fila,orquestrar}.ts e src/components/central-enriquecimento.tsx.
- Vendas e validação financeira em scripts/vendas02*.ts e src/lib/checkout/index.ts. Removida linha vazia final na rota Meta.
- Controle de modelos em src/lib/ia/{agente,modelo,controle}.ts, scripts/custos02.test.ts e docs/custos02.md.
- 39 testes finais passaram sobre 36 iniciais. Prisma, typecheck e build passaram. Oxlint saiu com código zero e aviso de estilo preexistente em pacote.ts. Sem ESLint configurado.
- Antes de ativar a operação, validar a atualidade dos canais e horários, aprovar o conteúdo final, configurar Pages e Access com isolamento, testar credenciais de sandbox do Mercado Pago e consentimento do WhatsApp. O adaptador Pages adiciona aviso conceitual ao HTML. Revisar a versão publicada protegida antes de compartilhar. Ver [regras comerciais](operacao-comercial.md).
