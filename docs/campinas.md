# Campinas · Guia da Sprint 1

## Uso local

A partir de `garimpo-main`, no Windows com Node 24.11 ou superior da série 24. O processamento usa o tsx já instalado no Rastro. Em uma cópia nova, instale as dependências da raiz e de `servicos/rastro` com `npm ci` e `npm ci --prefix servicos/rastro`. O SQLite requer os scripts nativos do better-sqlite3 e Prisma. Confirme a URL de banco antes de executar os comandos. Nesta instalação o SQLite local fica em `dados/garimpo.db`.

1. Prepare o banco com `npm run db` após atualizar o schema. Faça backup antes de atualizar uma instalação em uso. O projeto usa geração e db push, sem pasta histórica de migrations. As alterações desta sprint são aditivas. Não aceitar reset ou perda de dados.
2. Rode `npm run campinas -- --dry-run` para consultar os contatos da esteira e calcular a seleção em memória. Sem gravação da rodada ou exportação.
3. Rode `npm run campinas` para persistir e exportar. Cada rodada gera nova pasta `dados/campanhas/<id>/` com ranking e base completa em CSV e JSON. Prefira JSON para preservar tipos, telefones, origens e componentes. CSV usa ponto e vírgula e UTF-8.
4. Abra `npm run dev -- --hostname 127.0.0.1` ou, após `npm run build`, `npm start -- --hostname 127.0.0.1`. Entre em [Campanhas](http://127.0.0.1:3000/campanhas). Na primeira utilização, crie a conta local e pule integrações opcionais. Nunca publique uma instalação sem configurar o proprietário.
5. Na central, abra uma linha para ver componentes, fontes e lacunas. Limpar filtros revela as pendências. CSV e JSON abrangem todas as páginas do recorte filtrado. Histórico lista as últimas 50 execuções. Use `?execucao=<id>` para uma rodada específica. A leitura pela API `GET /api/v1/campanhas` usa a autenticação existente, aceita o mesmo parâmetro e retorna no máximo a base limitada pela configuração da rodada.
6. Com banco de desenvolvimento SQLite e cliente gerado, execute `npm test`, `npm run typecheck`, `npm run build` e `git diff --check`. O teste de persistência usa SQLite temporário separado. Não há script de lint no projeto.

## Dados e limites

A entrada fixa de dezembro de 2026 está em `triagem-campinas/0.json` a `9.json`. O índice precisa corresponder ao termo em `src/lib/campanhas/config.ts`. Arquivos cards, fichas, antigos rankings e quentes são auxiliares ou resultados derivados. Não entram como novas empresas. Os dados privados não acompanham o clone público.

O arquivo `fontes.json` complementa volumes ausentes por trecho de nome com um único resultado. A revisão local `revisao-s1.json` usa a chave placeId original e exige fonte HTTP(S) e data de verificação ISO. Aceita presença, domínio, atividade datada, WhatsApp, e-mail, impedimento e observação. Para registrar uma restrição, informe impedimento com fonte e data. Não registre dados sensíveis. Não deduza ausência de site de um campo vazio. Registre SOCIAL_ONLY como hipótese revisada quando só localizar redes em consultas complementares. Revisar novamente antes de qualquer abordagem.

O par de arquivos privados, os lotes originais e o banco devem permanecer sob acesso restrito. Os relatórios offline contêm contatos comerciais. Não colocar em public, não enviar ao GitHub. A data da coleta representa o dia da base, não o momento de acesso de cada ficha. A atividade perde pontos ao longo do tempo. O dia usado no cálculo fica nos parâmetros da rodada.

O enriquecimento incremental tem sua própria [fila retomável e orientações de operação](sprint-2.md). O comportamento abaixo sobre interrupção da importação aplica-se ao comando original.

## Regras comerciais

Os 22 públicos têm prioridade, termos, sinônimos, hipótese de ticket e estratégia. Dez termos já pesquisados são reclassificados quando a categoria identifica públicos específicos. A classificação é uma inferência. O score anterior do mapa continua independente. A elegibilidade exige Campinas no endereço, oportunidade revisada, canal disponível, volume positivo ou atividade recente, mínimo de 75, segmento ativo e ausência de veto. Fichas com contato compartilhado ou já na esteira ficam fora. A data da última atividade pode ser desconhecida mesmo com avaliações. Nesse caso o componente recebe zero.

O desempate usa necessidade digital, completude, potencial econômico, contato, atividade e nome. Confiança é a proporção preenchida entre localização, contato, nota, volume, avaliação digital e atividade datada. Não estima probabilidade de venda. O corte, pesos, meta e teto bruto ficam em config.ts. A reserva contém elegíveis além da meta. O sistema não muda de cidade nem consulta o Google por conta própria.

O importador rejeita entradas inválidas, mantém alertas de lotes parciais e grava histórico separado por execução. Em falha, confira as fontes e rode novamente. A transação tem limite de 60 segundos e não sobrescreve o Achado já existente. Uma interrupção abrupta pode deixar uma execução em curso. Não há retomada automática de jobs ou reenvios. O custo direto de modelos desta rotina é zero. Nenhum dado financeiro ou comercial posterior à seleção é simulado.

