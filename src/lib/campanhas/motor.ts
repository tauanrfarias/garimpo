import {normalizarNumero,variantes} from "../telefone"
import {classificarSite} from "../site"
import {campanha,pesos,type Segmento} from "./config"

export type Presenca=keyof typeof pesos.digital
export type Local={
  placeId:string|null; nome:string; telefone:string|null; endereco:string|null; site:string|null;
  categoria:string|null; nota:number|null; totalAvaliacoes:number|null; linkMaps:string|null;
  latitude:number|null; longitude:number|null
}
export type Pesquisa={
  presenca?:Presenca; fonte:string; website?:string; atividade?:string; whatsapp?:string;
  email?:string; impedimento?:string; observacao?:string; verificado?:string
  instagram?:string; facebook?:string; servicos?:string
}
export type Entrada=Local & {segmento:Segmento; origens:string[]; fonteVolume?:string; pesquisa?:Pesquisa; enriquecimento?:import("./tipos-s2").PesquisaS2}
const normal=(v:string|null)=>v?.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()||""
function dominio(x:Local){
 const s=classificarSite(x.site)
 return s.tipo==="proprio"?new URL(s.url).hostname.replace(/^www\./,""):null
}
export function coincide(a:Local,b:Local){
 if(a.placeId && a.placeId===b.placeId)return true
 const mesmoNome=normal(a.nome)===normal(b.nome)
 const endereco=normal(a.endereco)
 const mesmoLocal=!!endereco && endereco===normal(b.endereco)
 if(endereco && b.endereco && !mesmoLocal)return false
 const perto=a.latitude!=null && a.longitude!=null && b.latitude!=null && b.longitude!=null &&
   Math.hypot(a.latitude-b.latitude,a.longitude-b.longitude)<0.00025
 const telefone=variantes(a.telefone).some(n=>variantes(b.telefone).includes(n))
 const site=dominio(a)
 return mesmoNome && (mesmoLocal || (perto && (telefone || (!!site && site===dominio(b)))) ||
   (telefone && !a.endereco && !b.endereco && !a.placeId && !b.placeId && a.latitude==null && b.latitude==null))
}
export function deduplicar(lista:Entrada[]){
 const unicos:Entrada[]=[]
 for(const l of lista){
  const anterior=unicos.find(x=>coincide(x,l))
  if(!anterior){unicos.push({...l,origens:[...l.origens]});continue}
  anterior.origens.push(...l.origens)
  anterior.telefone??=l.telefone
  if(anterior.totalAvaliacoes==null){
    anterior.totalAvaliacoes=l.totalAvaliacoes
    anterior.fonteVolume=l.fonteVolume
  }
  // Uma restrição prevalece mesmo quando o registro chegou depois.
  if(l.pesquisa?.impedimento || !anterior.pesquisa)anterior.pesquisa=l.pesquisa
  anterior.nota??=l.nota
  if(!anterior.site || dominio(l))anterior.site=l.site
  anterior.endereco??=l.endereco
 }
 return unicos
}
export function faixa(n:number){return pesos.faixas.find(([lim])=>n>=lim)![1]}
const pontos=(n:number|null,tabela:number[][])=>n==null?0:tabela.find(([lim])=>n>=lim)?.[1]??0
export function canaisDe(x:Entrada){
 const p=x.pesquisa
 const telefone=normalizarNumero(x.telefone)
 const link=classificarSite(x.site)
 const url=link.url?new URL(link.url):null
 const host=url?.hostname.replace(/^www\./,"")
 const wa=host==="wa.me"?url?.pathname.slice(1):host==="api.whatsapp.com"&&url?.pathname==="/send"?url.searchParams.get("phone"):null
 const publicado=wa&&/^\+?55\d{10,11}$/.test(wa)?normalizarNumero(wa):null
 const whatsapp=normalizarNumero(p?.whatsapp)??(!telefone||telefone===publicado?publicado:null)
 return {telefone,whatsapp,host,link,numeros:[...new Set([...variantes(telefone),...variantes(whatsapp)])]}
}
export function avaliar(x:Entrada,dia:string,conflito=false){
 const p=x.pesquisa
 const {telefone,whatsapp,host,link}=canaisDe(x)
 const contradicao=(p?.website||(link.tipo==="proprio"||link.tipo==="hospedada"))&&["NO_WEBSITE","SOCIAL_ONLY","LINK_AGGREGATOR"].includes(p?.presenca??"")
 const presenca:Presenca=contradicao||!p?.fonte||(p.verificado&&p.verificado>dia)?"UNKNOWN":p.presenca??"UNKNOWN"
 const dias=p?.atividade?(Date.parse(dia)-Date.parse(p.atividade))/86400000:Infinity
 const componentes={
   digital:pesos.digital[presenca],economico:pesos.ticket[x.segmento.ticket],
   reputacao:pontos(x.nota,pesos.nota),volume:pontos(x.totalAvaliacoes,pesos.volume),
   contato:whatsapp?pesos.contato.whatsapp:telefone?pesos.contato.telefone:p?.email?pesos.contato.email:0,
   atividade:dias>=0?pesos.atividade.find(([max])=>dias<=max)?.[1]??0:0
 }
 const score=Math.min(100,Object.values(componentes).reduce((a,b)=>a+b,0))
 const campinas=/\bCampinas\s*[-,/]\s*SP\b/i.test(x.endereco||"")
 const faltas=[
  !campinas?"Endereço em Campinas":null, !componentes.contato?"Contato":null,
  x.nota==null?"Nota":null,x.totalAvaliacoes==null?"Volume":null,
  presenca==="UNKNOWN"?"Presença digital":null,!(dias>=0&&Number.isFinite(dias))?"Atividade datada":null
 ].filter((v):v is string=>!!v)
 const confianca=Math.round(100*(6-faltas.length)/6)
 const bloqueios=[
  !x.segmento.ativo?"Segmento inativo":null,
  x.segmento.id==="ar"&&!/climatiza|condicionado|refrigera/i.test(x.categoria+" "+x.nome)?"Revisar aderência à climatização":null,
  x.segmento.id==="piscinas"&&!/constru|instala/i.test(x.categoria+" "+x.nome)?"Confirmar construção de piscinas":null,
  p?.impedimento,conflito?"Telefone compartilhado":null,!campinas?"Localidade pendente":null,
  !componentes.contato?"Sem contato":null,!componentes.digital?"Oportunidade não verificada":null,
  !x.totalAvaliacoes&&!componentes.atividade?"Atividade sem evidência suficiente":null,
  score<campanha.minCommercialScore?"Abaixo do corte":null
 ].filter((v):v is string=>!!v)
 return {...x,telefone,whatsapp,email:p?.email??null,website:p?.website??((link.tipo==="proprio"||link.tipo==="hospedada")?link.url:null),
   instagram:p?.instagram??(host==="instagram.com"?link.url:null),facebook:p?.facebook??(host==="facebook.com"?link.url:null),
   bairro:x.endereco?.match(/ - ([^,]+), Campinas - SP/i)?.[1]??null,
   cidade:campinas?"Campinas":null,uf:campinas?"SP":null,presenca,componentes,score,faixa:faixa(score),
   confianca,faltas,bloqueios,decisao:"PENDENTE",dia,coleta:campanha.coleta,
   motivo:bloqueios.join(" · ")||[p?.observacao,x.segmento.beneficio].filter(Boolean).join(" · ")}
}
export type Ficha=ReturnType<typeof avaliar>
export function selecionar(lista:Entrada[],dia:string,meta:number=campanha.qualifiedLeadTarget){
 const unicos=deduplicar(lista)
 const canais=unicos.map(x=>canaisDe(x).numeros)
 const contagem=new Map<string,number>()
 for(const n of canais.flat())contagem.set(n,(contagem.get(n)??0)+1)
 const ordem=unicos.map((x,i)=>avaliar(x,dia,canais[i].some(n=>contagem.get(n)!>1)))
 .sort((a,b)=>b.score-a.score||b.componentes.digital-a.componentes.digital||b.confianca-a.confianca||
 b.componentes.economico-a.componentes.economico||b.componentes.contato-a.componentes.contato||
 b.componentes.atividade-a.componentes.atividade||a.nome.localeCompare(b.nome,"pt-BR"))
 let elegiveis=0
 for(const x of ordem){
   if(!x.bloqueios.length)x.decisao=++elegiveis<=meta?"SELECIONADO":"RESERVA"
   else if(x.pesquisa?.impedimento||x.presenca==="GOOD_WEBSITE")x.decisao="EXCLUÍDO"
 }
 return ordem
}

