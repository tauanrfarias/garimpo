# Revisão local do Garimpo

A instalação usa Next.js 16.5.0. Os blocos do Next e as alterações locais existentes foram mantidos. A revisão usou a documentação instalada de páginas, rotas e componentes de servidor e cliente. Não houve upgrade, migração do banco operacional, publicação ou envio.

## O que o código valida

| Área | Arquivos principais | Comportamento |
|---|---|---|
| Comercial | config/precos.json, src/lib/precos.ts, comercial.ts e campanha-local.ts | Conversão de reais, faixas, classificação, exclusão de protegidos e cruzamento com Campinas |
| Painel | src/app/(painel)/comercial, esteira, negocios/[id], cobrancas, src/components/quadro.tsx e tela-acesso.tsx | Projeções filtradas, valores acordados e resultados gerais separados |
| Pagamento e simulação | src/lib/checkout/index.ts, comercial/sales.ts, comercial/sales-negociacao.ts e campanhas/config.ts | Pagamento confirmado não incrementa o valor de contrato. O simulador preserva a oferta histórica, investiga objeções e oferece divisão |
| Dados locais | scripts/conferir-comercial.ts e estimativas.ts | Conferência SQLite somente leitura. Atualização local em dados/comercial-campinas, ignorada pelo Git |
| Rastro | src/lib/overpass.ts, rastro.ts, catalogo.ts, achados.ts, oportunidades.ts, servicos/rastro/src/maps/browser-manager.ts | Consulta com limite de tempo, fila de abas, mesclagem e filtro por raio |
| Presença | src/lib/site.ts, prioridade.ts, campanhas/motor.ts, src/acoes/revisar-site.ts, src/components/revisar-site.tsx, busca-rastro, fontes-rastro, mapa-rastro, mira-garimpo e painel-oportunidades | Estado por achado em Config, validação, pesquisa voluntária e pontuação comum |
| Demonstração | src/lib/demonstracao.ts, negocios.ts, previas.ts, modelos.ts, etapas.ts, ia/agente.ts, src/acoes/operacao.ts, src/components/demo.tsx, cliente.tsx e visao-geral.tsx | Prompt com lista de campos permitidos, revisão obrigatória, evento transacional, proteção da etapa e exclusão de links locais nas sugestões |
| Interface e API | src/app/(painel)/chaves, conversas, previas e rastro, src/app/api/v1, negocios/[id], negocios/[id]/etapa, rastro e src/lib/catalogo-api.ts | Contrato da API, comercialInterno, erro 409 sem_demonstracao e histórico de modelos |
| Testes | scripts/revisao.test.ts, fila-rastro.test.ts, roteiro.test.ts, sales.test.ts, vendas02-financeiro.ts e dados/revisao-ui.mjs | Cenários fictícios e integrações simuladas. O teste visual usa o esquema SQLite local, um banco novo e Chrome sem janela |

## Regras que dependem da operação

AGENTS.md, CLOSER.md, SEO-GEO.md e as skills 00, 01, 02, 03, 04 e 06 orientam a equipe. A confirmação da unidade, pesquisa visual, autorização de imagens, registro dos termos na ficha antes de propor, aprovação Premium, condições de domínio e suporte e medição após publicação dependem do responsável. O prompt não configura extensões, credenciais ou integrações. O tsconfig.json separa demonstracoes do painel.

## Verificação e pendências

- O SQLite apontado por dados/.banco tinha zero negócios. O ranking usado foi o de oito empresas de Campinas/SP. Os registros estão em dados/comercial-campinas. O ticket alto do segmento sustenta uma classificação inicial e precisa de confirmação por empresa.
- Não havia CLOSER.md nem tabela aprovada por plano. O manual foi criado a partir do pedido. A fase de lançamento foi inferida da política. A meta de leads da prospecção não define a meta de contratos. Até aprovação, metaInicial e campos dos três planos ficam nulos. A simulação RG não alimenta as projeções.
- O build do Next com saída .next-revisao passou após liberar a criação de junções pelo Turbopack. O Chrome local verificou 1280, 390 e 320 px, foco, hover, toque emulado, movimento reduzido, texto da ficha sem JavaScript, cópia com área de transferência simulada e alternativa manual. O fluxo verificou revisão persistente, histórico de modelos, bloqueio sem demonstração, links locais e externos e preservação da etapa posterior.
- Uma consulta mínima ao Overpass em Campinas retornou um elemento. Erros do provedor foram simulados. Não foram executadas consultas reais à bio do Instagram ou ao Serper, nem auditorias Lighthouse, publicação, indexação ou medição em produção. A consulta de bio depende de um perfil público identificado e do conteúdo disponível na resposta.
- Os testes de checkout usam mocks. Não houve geração de cobrança real, disparo de mensagens ou consumo de serviços pagos.
