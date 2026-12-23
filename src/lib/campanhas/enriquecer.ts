import {z} from "zod"
import {normalizarNumero} from "../telefone"
import {classificarSite} from "../site"
import {pesos} from "./config"
import {avaliar,type Presenca} from "./motor"
import type {Linha} from "./relatorio"
import type {Evidencia} from "./tipos-s2"

const url=z.url({protocol:/^https?$/})
const texto=z.string().trim().min(1).max(1500)
export const evidencia=z.strictObject({campo:texto,valor:texto,fonte:texto,url,data:z.iso.date(),
 confianca:z.int().min(0).max(100),status:z.enum(["VALIDADO","PENDENTE","DIVERGENTE"])})

export function aplicar(f:Linha, registros:Evidencia[]){
 const x=structuredClone(f)
 const alterados:string[]=[]
 const evidencias:Evidencia[]=[]
 const vistos=new Set<string>()
 for(const registro of [...registros].sort((a,b)=>b.confianca-a.confianca)){
  const r=evidencia.safeParse(registro)
  if(!r.success)continue
  const e=r.data
  const chave=JSON.stringify(e)
  if(vistos.has(chave))continue
  vistos.add(chave)
  evidencias.push(e)
  if(e.status!=="VALIDADO")continue
  if(e.data>f.dia||e.confianca<80){e.status="PENDENTE";continue}
  const {campo,valor}=e
  const p=x.pesquisa??{fonte:e.url,verificado:e.data}
  function preencher(atual:unknown,novo:unknown,gravar:()=>void){
   if(novo==null){e.status="PENDENTE";return}
   if(atual!=null&&atual!==""&&atual!=="UNKNOWN"){
    if(atual!==novo)e.status="DIVERGENTE"
    return
   }
   gravar()
   alterados.push(campo)
  }
  switch(campo){
   case "nota":case "totalAvaliacoes":{
    const n=Number(valor.replace(",","."))
    const ok=campo==="nota"?n>=1&&n<=5:Number.isSafeInteger(n)&&n>=0
    preencher(x[campo],ok?n:null,()=>{x[campo]=n;if(campo==="totalAvaliacoes")x.fonteVolume=e.url})
    break
   }
   case "telefone":case "whatsapp":{
    const n=normalizarNumero(valor)
    if(campo==="whatsapp"&&x.telefone&&n!==normalizarNumero(x.telefone)){
     e.status="DIVERGENTE";break
    }
    preencher(x[campo],n&&/^55\d{10,11}$/.test(n)?n:null,()=>{
     x[campo]=n
     if(campo==="whatsapp")x.pesquisa={...p,whatsapp:n!}
    })
    break
   }
   case "endereco":case "categoria":
    preencher(x[campo],valor,()=>{x[campo]=valor});break
   case "website":case "instagram":case "facebook":case "site":{
    const ok=url.safeParse(valor).success && (campo==="website"?classificarSite(valor).tipo==="proprio":
     campo==="site"||new URL(valor).hostname.replace(/^www\./,"")===campo+".com")
    if((campo==="website"||campo==="site"&&classificarSite(valor).tipo==="proprio")&&
     ["SOCIAL_ONLY","NO_WEBSITE","LINK_AGGREGATOR"].includes(p.presenca??"")){e.status="DIVERGENTE";break}
    preencher(x[campo],ok?valor:null,()=>{
     x[campo]=valor
     if(campo!=="site")x.pesquisa={...p,[campo]:valor}
    })
    break
   }
   case "atividade":case "servicos":case "email":{
    const ok=campo==="atividade"?z.iso.date().safeParse(valor).success&&valor<=e.data:campo!=="email"||z.email().safeParse(valor).success
    preencher(p[campo],ok?valor:null,()=>{x.pesquisa={...p,[campo]:valor}})
    break
   }
   case "presenca":{
    if((x.website||classificarSite(x.site).tipo==="proprio")&&["NO_WEBSITE","SOCIAL_ONLY","LINK_AGGREGATOR"].includes(valor)){
     e.status="DIVERGENTE";break
    }
    preencher(p.presenca,Object.hasOwn(pesos.digital,valor)&&valor!=="UNKNOWN"?valor:null,()=>{
     x.pesquisa={...p,presenca:valor as Presenca,fonte:e.url,verificado:e.data}
    })
   }
  }
 }
 const ficha={...avaliar(x,f.dia,f.bloqueios.includes("Telefone compartilhado")),id:f.id,decisao:f.decisao}
 return {ficha,alterados,evidencias}
}
