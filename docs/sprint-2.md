# Campinas · Enriquecimento incremental

## Operação

Use `npm run db` para atualizar o banco e gerar o cliente. A primeira campanha completa vem de `npm run campinas`. No painel autenticado em /campanhas, escolha uma ficha, os selecionados do ranking ou as pendentes. O histórico de execuções guarda as versões anteriores. Falhas aparecem no lote e no banco.

| Comando | Ação |
| --- | --- |
| `npm run enriquecer` | Processa pendentes ou continua a fila ativa |
| `npm run enriquecer -- estado` | Consulta a fila mais recente |
| `npm run enriquecer -- pausar` | Interrompe novas reservas |
| `npm run enriquecer -- retomar` | Continua a fila pausada |
| `npm run enriquecer -- selecionados` | Pesquisa os selecionados |
| `npm run enriquecer -- individual ID` | Pesquisa um ID de Achado da última execução completa |

Ajuste GARIMPO_LIMITE entre 1 e 500 na CLI. Empresas ainda sem pesquisa vêm primeiro. Dentro de cada grupo, ordena-se pelo score somado ao ganho digital possível, com desconto de 15 por outro bloqueio. Essa prioridade não altera o score. A fila aceita só uma operação aberta por campanha. Cada passo reserva até 12 itens em sequência. O painel precisa ficar aberto para continuar. Reabrir a tela ou executar a CLI permite prosseguir. Uma reserva interrompida volta após 60 segundos, até duas tentativas. O ranking é recalculado no fim, preservando fichas que falharam ou ficaram fora do lote.

## Fontes privadas

O serviço usa a [conciliação local](auditoria-s2.md) e o arquivo opcional `triagem-campinas/evidencias-s2.json`. As consultas web complementares desta sprint foram revisadas manualmente. O botão não faz busca web ao vivo. O arquivo é um objeto indexado pelo placeId exato. Cada valor é um array de objetos estritos.

| Chave | Conteúdo |
| --- | --- |
| campo | telefone, whatsapp, email, site, website, instagram, facebook, categoria, endereco, nota, totalAvaliacoes, atividade, servicos ou presenca. Outros campos são apenas documentais. |
| valor | Texto. Data ISO para atividade, número em texto para nota e volume |
| fonte, url | Identificação da fonte e endereço HTTP(S) |
| data | Dia da consulta em AAAA-MM-DD |
| confianca | Inteiro entre 0 e 100. Escala de revisão, sem interpretação probabilística |
| status | VALIDADO, PENDENTE ou DIVERGENTE |

Confirme identidade, endereço e canal antes de validar. Somente dados validados com confiança mínima de 80 e data não futura podem completar lacunas. O status de presença exige revisão expressa. Um diretório sem domínio cadastrado não prova ausência de site. Site com erro exige verificação do URL e procura de substituto antes de abordar. Datas de indexação não contam como atividade. Divergências ficam documentadas. Os dados privados, o SQLite e as exportações em dados/campanhas ficam fora do Git.

## Resultado de 21/12/2026

| Indicador | Antes | Depois |
| --- | ---: | ---: |
| Registros / únicos / repetidos | 176 / 175 / 1 | 176 / 175 / 1 |
| Pendentes / excluídos | 168 / 2 | 165 / 2 |
| Pesquisados pela nova fila / com novos campos | 0 / 0 | 168 / 7 |
| Presença classificada / desconhecida | 5 / 170 | 8 / 167 |
| WhatsApp identificado / atividade datada | 8 / 1 | 9 / 4 |
| Elegíveis / selecionados | 5 / 5 | 8 / 8 |
| Média geral / selecionados | 43,11 / 84,6 | 43,63 / 84,3 |
| Tokens de modelos da aplicação / custo direto | 0 / R$ 0 | 0 / R$ 0 |

Foram 168 sucessos em 168 tentativas. As 1.417 evidências por campo incluem dados existentes. São 1.408 validadas, sete pendentes e duas divergentes. Onze campos novos em sete empresas. Corte de 75, sem reservas, com 12 vagas abertas. A classificação digital mede a situação do canal revisado. Duas excluídas com domínio conhecido ainda aguardam análise de qualidade.

| Segmento | Empresas | Selecionadas antes | Depois |
| --- | ---: | ---: | ---: |
| Estética avançada | 20 | 2 | 3 |
| Oficinas de importados | 20 | 1 | 3 |
| Climatização comercial | 19 | 1 | 1 |
| Energia solar | 13 | 1 | 1 |
| Construção de piscinas | 20 | 0 | 0 |
| Esquadrias de alumínio | 20 | 0 | 0 |
| Móveis planejados | 20 | 0 | 0 |
| Arquitetura | 13 | 0 | 0 |
| Construtoras | 8 | 0 | 0 |
| Implantodontia | 8 | 0 | 0 |
| Design de interiores | 8 | 0 | 0 |
| Clínicas odontológicas | 4 | 0 | 0 |
| Reformas de alto padrão | 2 | 0 | 0 |

## Lacunas prioritárias

1. Para as 148 empresas sem contagem e 14 sem nota, recuperar fichas completas do Rastro vinculadas por identificador ou usar uma integração autorizada com Google Places Details, campos userRatingCount e rating. Confirmar localidade e telefone nos oito casos sem cada campo.
2. Para 167 classificações desconhecidas, conferir websiteUri, páginas oficiais, perfis comerciais e links de agendamento. Confrontar nome, endereço e telefone. Registrar o resultado da revisão e eventuais domínios alternativos.
3. Para 171 empresas sem atividade datada, registrar publicação do proprietário ou avaliação pública com data verificável. Confirmar WhatsApp por link comercial explícito, sem enviar mensagens.

O ranking nominal fica nas exportações privadas. Os custos se referem aos agentes da aplicação. Não incluem o ambiente de desenvolvimento.
