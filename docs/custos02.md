# Custos de IA e benchmark local

A busca em TS, JS, MJS e Python encontrou a geração de texto em src/lib/ia/modelo.ts. O agente de conversa fornece ficha, histórico limitado a 40 eventos, regras e pedido de JSON. A conexão faz um teste curto e uma consulta de modelos. Voz e transcrição têm fluxo separado em src/lib/voz. Não foram alteradas. Não foram encontrados geradores de texto independentes para pesquisa, briefing, copy ou renderização nesse caminho. Não se criou cache genérico para dados comerciais externos. Scoring, validações, horários, permissões, transições e publicação não precisam passar pelo modelo para usar estes controles.

A correção usa o pedido original e o erro mais recente. A lista negra continua sendo validada. O cache em memória guarda até 64 respostas por 30 segundos apenas na primeira tentativa de rascunho manual. A chave inclui versão, sistema, mensagens, modelo, provedor, parâmetros e contexto do lead. Alterações nesses dados invalidam o reaproveitamento. Respostas vazias ou truncadas e envios automáticos ficam de fora. A validação de JSON e termos proibidos é repetida mesmo em acertos.

## Configuração no servidor

- IA_MAX_SAIDA limita tokens de saída por chamada. O teto pedido pelo chamador continua valendo.
- IA_RETENTATIVAS aceita de 0 a 2, com padrão 2. Acima disso aplica 2. Não há repetição automática de erros HTTP.
- IA_CHAMADAS_DIA, IA_CHAMADAS_AGENTE, IA_CHAMADAS_LEAD, IA_CHAMADAS_LANDING e IA_CHAMADAS_CAMPANHA limitam tentativas por dia UTC por processo. Zero bloqueia e ausência mantém a configuração anterior. Os dois últimos dependem dos IDs opcionais em uso.landing e uso.campanha. O agente atual só fornece o lead. Reinícios zeram contadores e réplicas não os compartilham. O teto financeiro diário existente continua independente e também se aplica ao teste de conexão.
- IA_MODELO_ECONOMICO_OPENAI para sugestão, IA_MODELO_EQUILIBRADO_OPENAI para conversa e IA_MODELO_AVANCADO_OPENAI para escrita instruída são opcionais. Substitua OPENAI pelo identificador do provedor em maiúsculas. Sem configuração explícita usa o modelo conectado. Nenhum orçamento foi elevado.

O log estruturado [ia.uso] distingue latência em ms, tentativas adicionais, cache local, tokens reportados em cache, custo real e estimativa em USD pela tabela local sem descontos especiais. Campos desconhecidos ficam nulos. O registro legado de gasto recebe os detalhes em descricao e mantém colunas numéricas que podem usar zero para dados ausentes. Consulte o log para distinguir. O resultado se refere ao transporte e conteúdo recebido antes da validação comercial.

## Reprodução

Execute `node servicos/rastro/node_modules/tsx/dist/cli.mjs --test scripts/custos02.test.ts`.

Em 10 entradas sintéticas A,A,B,B,C,D,E,F,G,H, no mesmo processo com o mesmo modelo simulado e pedido, a política sem cache (resposta) fez 10 chamadas e a de rascunho (sugestao) fez 8 chamadas com 2 acertos. Ambas devolveram o texto esperado em 10/10, sem retentativas. Este controle isola o efeito de dois pedidos repetidos. Não mede qualidade comercial. Não houve rede, banco ou cobrança. Tokens, custos, tempo de produção, build, pesquisa, QA, intervenções e economia de contexto no Codex não foram medidos. A meta de 30–50% de tokens segue sem comprovação.
