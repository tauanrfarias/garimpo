# Auditoria local da campanha de Campinas

Na coleta de 21/12/2026, os dez lotes continham 176 registros e 175 identificadores distintos do Maps. A execução original no SQLite tinha 175 qualificações, com 168 pendentes, duas excluídas e cinco selecionadas. A presença digital era desconhecida em 170 casos.

## Conciliação

Comparação em leitura por `placeId` entre os lotes numerados e `Qualificacao.ficha`. A coluna central inclui a ocorrência repetida.

| Campo | Ocorrências preenchidas | Empresas com dado na ficha |
| --- | ---: | ---: |
| Nome, categoria, link Maps e coordenadas | 176 | 175 |
| Telefone | 168 | 167 |
| Endereço | 168 | 167 |
| Nota | 162 | 161 |
| Quantidade de avaliações | 19 | 27 |
| Campo de site do Maps | 49 | 48 |

**Coleta.** O volume já estava ausente em 157 ocorrências. As capturas limitadas frequentemente exibem só a nota. Horários de abertura e data de captura não comprovam atividade recente. O botão para adicionar um site não comprova inexistência de domínio.

**Importação.** A repetição entre dois segmentos explica a redução de uma linha. Oito referências de diretórios em `fontes.json` complementaram o volume, restando 148 lacunas. O vínculo por trecho único do nome merece revisão antes de substituir uma referência do Maps. Oito revisões em `revisao-s1.json` complementaram as fichas.

**Normalização.** O campo de site mistura redes, agregadores, mensagens e páginas próprias. O telefone normalizado não comprova WhatsApp. Oito fichas não confirmam a cidade pelo endereço. A consulta de origem não preenche essa lacuna.

**Persistência.** Nenhum campo preenchido do lote ficou vazio na ficha correspondente. Essa conferência mede cobertura, sem atestar a atualidade do valor. O histórico é preservado.

## Evidências recuperadas

O leitor local reaproveita os dados já importados e relaciona três fichas detalhadas e três dos dez cartões pelo identificador. Os outros sete cartões ficam fora da associação automática. Uma publicação datada do proprietário confirma a atividade já revisada.

O dossiê associado pelo identificador do arquivo de lead acrescenta três referências de volume divergentes e uma indicação de serviços sujeita a confirmação. As contagens ficam separadas, sem soma ou substituição automática. As datas das evidências refletem a consulta original. A presença digital depende de revisão explícita.

O teste de leitura das 175 fichas produziu 1.489 evidências por campo e fonte, incluindo três divergências. Não houve nova coleta, contato ou escrita no banco durante a auditoria.
