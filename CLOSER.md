# Manual comercial interno do Garimpo

Consulte config/precos.json e GET /api/v1/negocios/{id} antes de preparar a proposta. comercialInterno nulo exige conferência humana do histórico. Campos nulos na tabela indicam aprovação pendente. A simulação RG é histórica e não autoriza ofertas. Confirme o valor acordado antes de cobrar.

## 2. Política comercial e atendimento

- Use config/precos.json como única tabela vigente e consulte o manual comercial CLOSER.md da operação. Reutilize valores aprovados localmente. Não invente números nem copie preços de relatórios. Registre fase comercial, meta inicial e os planos Essencial, Profissional e Premium. Para cada plano configure precoRegular, implantacao, primeiraNegociacao, valorMinimo, descontoMaximo e mensalidade.
- Registre porte, valor do serviço e escopo nas observações. Justifique o plano individualmente. Página simples e contato favorecem Essencial. Portfólio elaborado e serviços de maior valor favorecem Profissional. Várias páginas, unidades, catálogo extenso ou grande porte indicam Premium sujeito a validação humana. Separe e-commerce, sistemas e integrações avançadas para orçamento específico.
- Apresente a implantação de lançamento sem desconto espontâneo. Investigue a objeção e ofereça pagamento dividido antes de negociar. Deixe o piso para último caso, preferencialmente à vista. Respeite o desconto máximo, sem acumular descontos, reduzir a mensalidade ou simular descontos pelo preço regular.
- Preveja Pix à vista ou metade na aprovação e metade antes da publicação. Cartão conforme disponibilidade e taxas. Primeira mensalidade 30 dias após a publicação, sem fidelidade obrigatória.
- Inclua domínio .com.br padrão em nome do cliente, renovação anual pela operação enquanto ativo e adimplente, hospedagem, SSL, monitoramento básico, suporte, manutenção técnica e uma pequena alteração mensal de conteúdo sem acúmulo. Exclua alterações ilimitadas, novas funções, redesign e gestão de tráfego. Não garanta resultados.
- Antes de enviar proposta, mude a ficha local de sem_proposta para proposta_apresentada e registre os termos. Confira também o banco antes de recalcular estimativas locais. Preserve propostas, negociações e contratos.
- Atualize as skills de operação, prospecção fria, pesquisa de leads, negociação por WhatsApp, objeções e governança para consultar a mesma política, a tabela e comercialInterno na API. Registre plano e motivo por lead.

## 3. Motor de preços, campanhas e painel Comercial

- Centralize regras em src/lib/precos.ts e src/lib/comercial.ts. Leia reais da configuração e converta para centavos inteiros nos cálculos e na API. Formate BRL na interface. Valide implantação maior ou igual à primeira negociação, primeira negociação maior ou igual ao piso, piso e mensalidade positivos e desconto máximo igual à diferença entre implantação e piso.
- Use nome, categoria e observações para sugerir plano e motivo. Considere alterações de escopo. Preserve a classificação individual da campanha quando aplicável. Suprima novas sugestões para negócios já contatados, com valor fechado, cobrança, proposta, negociação, contrato ou etapa além de ENCONTRADO e PREVIA_PRONTA.
- Cruze campanha e banco por telefone ou WhatsApp normalizado, incluindo DDI e números alternativos, ou por nome normalizado e cidade. Evite duplicar a ficha local quando o negócio já estiver cadastrado. Não misture cidades homônimas. Adapte os dados de campanha e a cidade à instalação.
- Crie /comercial e o item correspondente no menu. Separe resultados gerais de projeções filtráveis. Exiba clientes fechados em relação à meta, valor fechado informado e cobranças efetivamente pagas. Não some pagamentos e contratos entre si. Ao atingir a meta, peça revisão humana e mantenha os preços.
- Filtre projeções por nome, segmento e plano. Mostre quantidade por plano, implantação total e mínima, receita recorrente mensal e anual, potencial em 12 meses e médias de implantação e mensalidade. Potencial anual equivale à implantação mais 12 mensalidades. Exclua orçamentos separados das somas e identifique a origem das fichas.
- Mostre plano, justificativa e faixas internas na ficha. Mostre plano, implantação e mensalidade ou indicação de orçamento separado nos cartões da esteira. Adicione filtro por plano combinado com pesquisa e limite a exibição depois da filtragem.
- Exponha comercialInterno no GET /api/v1/negocios/{id} para uso interno e atualize o catálogo da API. Retire valores comerciais fixos de exemplos de cobrança e da tela de acesso. Solicite o valor acordado. Projeções não geram cobranças.
- Organize as campanhas com fichas JSON e CSV, evidências de consulta e triagem, ranking, relatório comercial, projeções financeiras, abordagens e manual de negociação. Mantenha auditorias, pareceres, capturas desktop e celular e relatórios Lighthouse como material privado. Use dados próprios.
- Adapte o script Bun de atualização de estimativas à campanha local. Recalcule só fichas sem proposta elegíveis e regenere as projeções, os trechos de relatório e o CSV. A conferência de negociações no banco é uma etapa separada do script local.

## Operação local de Campinas

A campanha privada fica em dados/comercial-campinas. Confira a ficha e grave statusComercial como proposta_apresentada e termos com data, escopo, plano, implantação, mensalidade e pagamento antes de apresentar. Preserve o registro anterior. Sem autorização, interrompa antes do envio.

Execute separadamente `bun scripts/conferir-comercial.ts` e `bun scripts/estimativas.ts`. A conferência lê o SQLite em modo somente leitura. Repita se houver qualquer movimentação. As projeções usam centavos e apenas fichas elegíveis.
