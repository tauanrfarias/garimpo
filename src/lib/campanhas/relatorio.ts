import type {Ficha} from "./motor"
export function resumo(fichas:Ficha[],alertas:string[]){
 const selecionados=fichas.filter(f=>f.decisao==="SELECIONADO")
 const brutos=fichas.reduce((s,f)=>s+f.origens.length,0)
 const segmentos=[...new Set(fichas.map(f=>f.segmento.nome))].map(nome=>{
   const grupo=fichas.filter(f=>f.segmento.nome===nome)
   return {nome,unicos:grupo.length,qualificados:grupo.filter(f=>!f.bloqueios.length).length,
     selecionados:grupo.filter(f=>f.decisao==="SELECIONADO").length}
 }).sort((a,b)=>b.selecionados-a.selecionados||b.unicos-a.unicos)
 const lacunas=Object.fromEntries([...new Set(fichas.flatMap(f=>f.faltas))].map(k=>[k,fichas.filter(f=>f.faltas.includes(k)).length]))
 return {brutos,unicos:fichas.length,duplicados:brutos-fichas.length,elegiveis:fichas.filter(f=>!f.bloqueios.length).length,
 selecionados:selecionados.length,media:selecionados.length?Math.round(10*selecionados.reduce((s,f)=>s+f.score,0)/selecionados.length)/10:null,
 segmentos,lacunas,alertas}
}
export type Resumo=ReturnType<typeof resumo>
export type Linha=Ficha & {id:string}
export function csv(fichas:Linha[]){
 const valores=fichas.map(({id,nome,segmento,presenca,decisao,score,faixa,confianca,componentes,telefone,whatsapp,endereco,site,website,linkMaps,fonteVolume,pesquisa,motivo,faltas,origens,coleta,dia})=>({
  id,nome,segmento:segmento.nome,presenca,decisao,score,faixa,confianca,...componentes,telefone,whatsapp,endereco,site,website,linkMaps,fonteVolume,fonte:pesquisa?.fonte,atividadeEm:pesquisa?.atividade,motivo,pendente:faltas.join(" / "),origens:origens.join(" / "),coleta,dia
 }))
 const celula=(v:unknown)=>'"'+String(v??"").replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 return "\ufeff"+[Object.keys(valores[0]??{}),...valores.map(v=>Object.values(v))].map(l=>l.map(celula).join(";")).join("\r\n")
}

