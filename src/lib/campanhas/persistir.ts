import type {PrismaClient} from "../../generated/prisma/client"
import {variantes} from "../telefone"
import {repositorio} from "./repositorio"
import {campanha,pesos,segmentos} from "./config"
import {importar} from "./importar"
import {avaliar,canaisDe,selecionar} from "./motor"
import {aplicar} from "./enriquecer"
import {resumo} from "./relatorio"
import {politicaInicial} from "./contratos"

export async function executar(db:PrismaClient,dir:string,dia:string,simular=false,
 lote?:{lista:import("./motor").Entrada[],filaId:string}){
 const id=campanha.id
 const parametros=JSON.stringify({campanha,pesos,segmentos,dia,politicaInicial,filaId:lote?.filaId})
 const repo=repositorio(db)
 const inicial=simular||lote?null:await repo.iniciar(id,campanha.city,parametros)
 try{
  const {lista,alertas}=lote?{lista:lote.lista,alertas:[] as string[]}:importar(dir)
  if(!lista.length)throw Error("Sem registros válidos")
  return await repo.transacao(async tx=>{
    const job=lote&&!simular?await tx.vincular(lote.filaId,id,parametros):inicial
    if(!lote){
      const antigas=await tx.anteriores(id)
      for(const l of lista){
        const anterior=antigas.get(l.placeId)
        const pesquisa=anterior?.enriquecimento
        if(!anterior||!pesquisa)continue
        const nova=aplicar({...avaliar(l,dia),id:anterior.id},pesquisa.evidencias)
        Object.assign(l,nova.ficha,{enriquecimento:{...pesquisa,evidencias:nova.evidencias,reutilizado:true}})
      }
    }
    const negocios=await tx.contatos()
    const ids=new Set(negocios.map(n=>n.placeId).filter(Boolean))
    const canais=new Set(negocios.flatMap(n=>[...variantes(n.telefone),...variantes(n.whatsapp)]))
    for(const l of lista){
      const contato=canaisDe(l).numeros
      if(ids.has(l.placeId)||contato.some(n=>canais.has(n))){
        l.pesquisa={fonte:l.linkMaps||"Esteira",...l.pesquisa,impedimento:l.pesquisa?.impedimento||"Possível vínculo com a esteira"}
      }
    }
    const ordem=selecionar(lista,dia)
    const dados=resumo(ordem,alertas)
    if(!job)return {id:null,dados,fichas:ordem.map(x=>({...x,id:x.placeId!}))}
    const coleta=new Date(campanha.coleta+"T00:00:00-03:00")
    const fichas=await tx.concluir(job.id,ordem,dados,coleta)
    return {id:job.id,dados,fichas}
  })
 }catch(e){
   if(inicial)await repo.falhar(inicial.id)
   throw e
 }
}

