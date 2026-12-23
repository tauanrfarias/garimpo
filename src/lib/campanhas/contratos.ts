import {z} from "zod"
import type {Linha} from "./relatorio"

// A execução determinística independe de permissões externas.
export const politicaInicial = {
  versao:1, permissoes:[] as readonly string[], tentativas:0, tokensPorExecucao:0,
  centavosPorLead:0, centavosPorCampanha:0
} as const

export const contextoPesquisa=z.strictObject({
  versao:z.literal(1),execucaoId:z.string().min(1),achadoId:z.string().min(1),
  nome:z.string().min(1),cidade:z.string().nullable(),segmento:z.string(),
  pendencias:z.array(z.string()),origens:z.array(z.url({protocol:/^https?$/}))
})
export function prepararContexto(execucaoId:string,f:Linha){
  return contextoPesquisa.parse({versao:1,execucaoId,achadoId:f.id,nome:f.nome,cidade:f.cidade,
    segmento:f.segmento.id,pendencias:f.faltas,origens:[f.linkMaps,f.fonteVolume,f.pesquisa?.fonte]
    .filter((s):s is string=>!!s&&/^https?:\/\//i.test(s))})
}
export const resultadoPesquisa=z.strictObject({
  versao:z.literal(1),execucaoId:z.string().min(1),achadoId:z.string().min(1),
  evidencias:z.array(z.strictObject({fonte:z.url({protocol:/^https?$/}),data:z.iso.date(),
    fato:z.string().min(1).max(500)})).max(10),
  hipoteses:z.array(z.string().max(300)).max(5)
})
export type ContextoPesquisa=z.infer<typeof contextoPesquisa>
export type ResultadoPesquisa=z.infer<typeof resultadoPesquisa>

