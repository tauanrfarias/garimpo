import {ok,rota} from "@/lib/api"
import {consultar} from "@/lib/campanhas/consulta"

export const dynamic="force-dynamic"
export const GET=rota(async req=>{
 const params=new URL(req.url).searchParams
 return ok(await consultar(params.get("execucao")||undefined))
})
