"use client"
import {useState} from "react"
import {ArrowDownToLine,ChevronDown,Search} from "lucide-react"
import {csv,type Linha,type Resumo} from "@/lib/campanhas/relatorio"
import {CentralEnriquecimento,Pesquisa,usarFila} from "./central-enriquecimento"

function baixar(linhas:Linha[],formato:"csv"|"json"){
 const url=URL.createObjectURL(new Blob([formato==="csv"?csv(linhas):JSON.stringify(linhas,null,2)],{type:formato==="csv"?"text/csv;charset=utf-8":"application/json"}))
 const link=document.createElement("a")
 link.href=url
 link.download="campinas."+formato
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
const campo="border border-linha rounded-lg bg-superficie p-2 text-sm min-w-0 min-h-11"
const rotulos:Record<string,string>={
 SELECIONADO:"Selecionado",RESERVA:"Reserva",PENDENTE:"Pendente",EXCLUÍDO:"Excluído",
 UNKNOWN:"A verificar",SOCIAL_ONLY:"Somente redes encontradas",BROKEN_WEBSITE:"Site indisponível",
 NO_WEBSITE:"Sem página detectada",LINK_AGGREGATOR:"Agregador de links",GOOD_WEBSITE:"Site profissional",
 OUTDATED_WEBSITE:"Site desatualizado",LOW_CONVERSION_WEBSITE:"Baixa conversão",
 LOW_PRIORITY:"Baixa prioridade",NURTURING:"Nutrição",medioAlto:"médio-alto",medio:"médio"
}
const legenda=(valor:string)=>rotulos[valor]??valor
const criterios:Record<keyof Linha["componentes"],[string,number]>={
 digital:["Digital",30],economico:["Potencial",20],reputacao:["Reputação",15],
 volume:["Volume",10],contato:["Contato",15],atividade:["Atividade",10]
}
const busca=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase()
function Detalhe({f,fila}:{f:Linha,fila:ReturnType<typeof usarFila>}){
 return <div className="bg-rebaixo p-4 space-y-4 text-sm [overflow-wrap:anywhere]">
   <div className="flex flex-wrap gap-2 justify-between items-center">
    <p><b>{f.nome}</b> · {legenda(f.presenca)} · {f.confianca}% de completude</p>
    {!fila.historico&&<button className={campo+" disabled:opacity-50 hover:underline"} disabled={fila.bloqueada} onClick={()=>fila.executar("individual",f.id)}>Enriquecer esta empresa</button>}
   </div>
   <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
    {(Object.keys(criterios) as (keyof typeof criterios)[]).map(k=>
     <div key={k} className="bg-superficie rounded-lg p-3"><dt className="text-tinta-2">{criterios[k][0]}</dt><dd className="font-bold">{f.componentes[k]} / {criterios[k][1]}</dd></div>)}
   </dl>
   <p><b>{legenda(f.decisao)}</b> · {f.motivo}</p>
   <div className="grid gap-4 sm:grid-cols-2">
    <div><strong>Evidências</strong><p>{f.endereco||"Endereço desconhecido"}</p>
     <p>{f.telefone||"Sem telefone"} · WhatsApp {f.whatsapp||"não confirmado"}</p>
     <p>Nota {f.nota??"—"} · Avaliações {f.totalAvaliacoes??"—"} · Atividade {f.pesquisa?.atividade??"sem data"}</p>
     <p>Coleta {f.coleta} · Análise {f.dia}</p>
     <p>{f.origens.join(", ")}</p></div>
    <div><strong>Hipótese comercial</strong><p>{f.segmento.dor} · {f.segmento.beneficio}. {f.segmento.estrategia}.</p>
      <p>Potencial do segmento · {legenda(f.segmento.ticket)} · Visual {f.segmento.visual}</p>
      <p>Pendências · {f.faltas.join(", ")||"Sem campos essenciais em branco"}</p>
      <p>{f.pesquisa?.observacao}</p></div>
   </div>
   <div className="flex gap-4 flex-wrap">{Object.entries({"Google Maps":f.linkMaps,"Link da ficha":f.site,"Contagem":f.fonteVolume,"Revisão":f.pesquisa?.fonte}).map(([k,url])=>url&&/^https?:\/\//i.test(url)&&<a key={k} href={url} rel="noreferrer" target="_blank" className="underline text-info">{k} ↗</a>)}</div>
   {f.enriquecimento&&<Pesquisa ficha={f} pesquisa={f.enriquecimento}/>}
 </div>
}
export function Central({dados:d,fichas,meta}:{dados:Resumo;fichas:Linha[];meta:number}){
 const fila=usarFila()
 const [termo,setTermo]=useState(""),[segmento,setSegmento]=useState(""),[status,setStatus]=useState(d.selecionados?"SELECIONADO":""),[digital,setDigital]=useState("")
 const [pagina,paginar]=useState(0),[ordem,ordenar]=useState("Score")
 const rows=fichas.filter(f=>(!segmento||segmento===f.segmento.nome)&&(!status||f.decisao===status)&&(!digital||f.presenca===digital)&&busca([f.nome,f.bairro,f.telefone].join(" ")).includes(busca(termo)))
 if(ordem==="Nome")rows.sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"))
 if(ordem==="Confiança")rows.sort((a,b)=>b.confianca-a.confianca)
 function filtro(label:string,v:string,alterar:(s:string)=>void,opcoes:string[]){
   return <label className="grid gap-1 min-w-0 text-xs font-semibold text-tinta-2">{label}
    <select className={campo+" w-full font-normal text-tinta"} aria-label={label} value={v} onChange={e=>{alterar(e.target.value);paginar(0)}}>
     {label!=="Ordenar"&&<option value="">{label==="Segmentos"?"Todos":"Todos os critérios"}</option>}
     {[...new Set(opcoes)].map(o=><option key={o} value={o}>{legenda(o)}</option>)}
    </select>
   </label>
 }
 function limpar(){
   setTermo("");setSegmento("");setStatus("");setDigital("");ordenar("Score");paginar(0)
 }
 return <>
 {d.alertas.map(a=><p className="text-alerta" key={a}>{a}</p>)}
 <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
  {[[d.brutos,"Registros brutos",d.duplicados+" repetido(s)"],[d.unicos,"Empresas únicas",d.segmentos.length+" segmentos"],[d.elegiveis,"Qualificadas",d.elegiveis-d.selecionados+" em reserva"],[d.media?.toLocaleString("pt-BR")??"—","Score médio","Das selecionadas"]].map(([n,l,h])=>
  <div key={l} className="bg-superficie rounded-2xl border border-linha p-4"><span className="text-tinta-2 text-sm">{l}</span><div className="font-display text-4xl my-1">{n}</div><span className="text-xs text-tinta-2">{h}</span></div>)}
 </div>
 <div className="rounded-2xl bg-[#102d29] text-white p-5 grid md:grid-cols-2 gap-6">
  <div><div className="flex justify-between items-center"><b>Meta da seleção</b><strong className="font-mono text-[#9af3be] text-xl">{d.selecionados} / {meta}</strong></div>
   <div role="progressbar" aria-label="Seleção de empresas" aria-valuenow={d.selecionados} aria-valuemax={meta} className="my-3 bg-white/15 rounded-full h-2"><div className="bg-[#9af3be] h-full rounded-full" style={{width:meta?100*d.selecionados/meta+"%":"0%"}}/></div>
   <p className="text-sm">{meta>d.selecionados?"Faltam "+(meta-d.selecionados)+" oportunidades verificadas. Priorize a pesquisa das fichas pendentes.":"Meta atingida."}</p>
  </div>
  <div><b>Dados a completar · {d.unicos} empresas</b><div className="grid sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2 gap-x-5 gap-y-1 text-sm mt-2">{Object.entries(d.lacunas).map(([l,n])=><div className="flex justify-between gap-1 border-b border-white/15" key={l}><span>{l}</span><b>{n}</b></div>)}</div></div>
 </div>
 <CentralEnriquecimento fila={fila} fichas={fichas} mostrarPendentes={()=>{
  limpar();setStatus("PENDENTE");document.getElementById("empresas")?.scrollIntoView()
 }}/>
 <section id="empresas" className="rounded-2xl bg-superficie border border-linha overflow-hidden scroll-mt-20">
  <div className="p-4 flex flex-wrap items-center gap-2">
   <h2 className="text-xl mr-auto" aria-live="polite">Empresas · {rows.length} de {d.unicos}</h2>
   <button onClick={limpar} className="text-sm text-tinta-2 underline underline-offset-4 min-h-11 px-2">Limpar filtros</button>
   {(["csv","json"] as const).map(fmt=><button aria-label={"Exportar "+rows.length+" empresas em "+fmt.toUpperCase()} className={campo+" flex items-center gap-2 hover:bg-rebaixo disabled:opacity-40"} key={fmt} disabled={!rows.length} onClick={()=>baixar(rows,fmt)}><ArrowDownToLine size={16}/>{fmt.toUpperCase()}</button>)}
  </div>
  <div className="grid grid-cols-2 xl:grid-cols-5 gap-2 px-4 pb-4">
   <label className="grid gap-1 col-span-2 xl:col-span-1 text-xs font-semibold text-tinta-2">Busca
    <span className={campo+" flex items-center gap-2"}><Search size={16}/><input type="search" className="min-w-0 w-full font-normal text-tinta" placeholder="Nome, bairro, telefone" aria-label="Buscar empresa" value={termo} onChange={e=>{setTermo(e.target.value);paginar(0)}}/></span></label>
   {filtro("Status",status,setStatus,fichas.map(f=>f.decisao))}
   {filtro("Segmentos",segmento,setSegmento,d.segmentos.map(s=>s.nome))}
   {filtro("Presença digital",digital,setDigital,fichas.map(f=>f.presenca))}
   {filtro("Ordenar",ordem,ordenar,["Score","Nome","Confiança"])}
  </div>
  {rows.slice(pagina*10,pagina*10+10).map((f,i)=><details key={f.id} className="border-t border-linha group">
   <summary className="flex cursor-pointer items-center gap-2 sm:gap-3 p-3 sm:p-4 hover:bg-rebaixo focus-visible:outline-offset-[-3px]">
    <span className="text-tinta-2 font-mono text-xs">{pagina*10+i+1}</span>
    <div className="min-w-0 flex-1"><b className="block truncate">{f.nome}</b><span className="block text-sm text-tinta-2 [overflow-wrap:anywhere]">{f.segmento.nome} · {f.bairro||f.cidade||"Local a validar"}</span>
     <span className={"inline-block rounded-md mt-1 px-2 py-0.5 text-xs font-semibold "+(f.decisao==="SELECIONADO"?"bg-ok-suave text-ok":"bg-rebaixo text-tinta-2")}>{legenda(f.decisao)}</span></div>
    <span className="hidden md:block text-sm text-tinta-2">{f.confianca}% confiança</span>
    <div className="text-right"><b className={!f.bloqueios.length?"text-ok":"text-tinta"}>{f.score} / 100</b><span className="block text-[10px] font-mono">{legenda(f.faixa)}</span></div>
    <ChevronDown size={16} className="group-open:rotate-180"/>
   </summary><Detalhe f={f} fila={fila}/>
  </details>)}
  <div className="px-3 py-1 flex flex-wrap items-center justify-between border-t border-linha text-sm" aria-live="polite"><button disabled={!pagina} className="min-h-11 disabled:opacity-40" onClick={()=>paginar(pagina-1)}>← Anterior</button>
  {rows.length?(pagina+1)+" de "+Math.ceil(rows.length/10):"Sem resultados"}
  <button disabled={(pagina+1)*10>=rows.length} className="min-h-11 disabled:opacity-40" onClick={()=>paginar(pagina+1)}>Próxima →</button></div>
 </section>
 <section className="bg-superficie border border-linha p-5 rounded-2xl">
  <h2 className="text-xl mb-4">Distribuição por segmento</h2>
  <div className="grid md:grid-cols-2 gap-x-10 gap-y-3">{d.segmentos.map(s=><div key={s.nome}>
   <div className="flex justify-between gap-2 text-sm"><span>{s.nome}</span><b>{s.selecionados} / {s.unicos}</b></div>
   <div className="h-1.5 rounded-full bg-rebaixo mt-1"><div className="h-full bg-ok rounded-full" style={{width:100*s.selecionados/s.unicos+"%"}}/></div></div>)}</div>
  <p className="mt-4 text-sm text-tinta-2">Selecionadas / únicas. Confiança mede preenchimento de seis evidências. SOCIAL_ONLY indica apenas redes entre os canais web encontrados. O potencial é uma hipótese do segmento.</p>
 </section>
 </>
}
