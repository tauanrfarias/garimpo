import "server-only"
import {db} from "@/lib/db"
import {campanha} from "./config"
import type {Linha,Resumo} from "./relatorio"

export async function consultar(id?:string){
 const historico=await db.execucao.findMany({where:{campanhaId:campanha.id},orderBy:{inicio:"desc"},take:50,
 select:{id:true,inicio:true,fim:true,status:true,erro:true}})
 const atual=id||historico.find(e=>e.fim&&!e.erro)?.id
 const exec=atual?await db.execucao.findFirst({where:{id:atual,campanhaId:campanha.id},include:{
 resultados:{orderBy:{posicao:"asc"},select:{ficha:true}}
 }}):null
 return {historico,id:exec?.id,meta:exec?JSON.parse(exec.parametros).campanha.qualifiedLeadTarget as number:0,
 dados:exec?.resumo?JSON.parse(exec.resumo) as Resumo:null,
 fichas:exec?.resultados.map(r=>JSON.parse(r.ficha) as Linha)??[]}
}
