"use client"

import {useCallback,useEffect,useRef,useState} from "react"
import {Pause,Play} from "lucide-react"
import {controlar} from "@/app/(painel)/campanhas/acoes"
import type {Linha} from "@/lib/campanhas/relatorio"
import type {EstadoS2,PesquisaS2} from "@/lib/campanhas/tipos-s2"

const botao="inline-flex justify-center items-center gap-2 min-h-11 px-3 rounded-lg border border-linha font-semibold disabled:opacity-50 enabled:hover:underline"
const valor=(centavos:number)=>(centavos/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})
const estados:Record<string,string>={CANCELADA:"Cancelada",ATIVA:"Em andamento",PAUSADA:"Pausada",PRONTA:"Atualizando ranking",CONCLUIDA:"Concluída"}

export function usarFila(){
 const [estado,definir]=useState<EstadoS2|null>(null)
 const [historico,verHistorico]=useState(false)
 const [ocupada,ocupar]=useState(true)
 const [falha,avisar]=useState(false)
 const sequencia=useRef(0)
 const executar=useCallback(async(acao:Parameters<typeof controlar>[0],id?:string)=>{
  const pedido=++sequencia.current
  ocupar(true)
  try{
   const proximo=await controlar(acao,id)
   if(pedido!==sequencia.current)return
   definir(proximo)
   avisar(false)
   if(acao!=="estado" && proximo?.status==="CONCLUIDA"){
    window.location.replace(window.location.pathname)
   }
  }catch{
   if(pedido===sequencia.current)avisar(true)
  }finally{
   if(pedido===sequencia.current)ocupar(false)
  }
 },[])
 useEffect(()=>{
  if(new URLSearchParams(window.location.search).has("execucao"))verHistorico(true)
  else void executar("estado")
  return ()=>{sequencia.current++}
 },[executar])
 useEffect(()=>{
  if(ocupada||falha||!estado||!["ATIVA","PRONTA"].includes(estado.status))return
  const timer=setTimeout(()=>void executar("avancar"),500)
  return ()=>clearTimeout(timer)
 },[estado,ocupada,falha,executar])
 return {estado,historico,executar,ocupada,falha,bloqueada:ocupada||falha||!!estado&&!["CONCLUIDA","CANCELADA"].includes(estado.status)}
}

export function CentralEnriquecimento({fila,fichas,mostrarPendentes}:{
 fila:ReturnType<typeof usarFila>,fichas:Linha[],mostrarPendentes:()=>void
}){
 const {estado:e,historico,executar,ocupada,bloqueada,falha}=fila
 const pendentes=fichas.filter(f=>f.decisao==="PENDENTE").length
 const selecionadas=fichas.filter(f=>f.decisao==="SELECIONADO").length
 const pesquisadas=fichas.filter(f=>f.enriquecimento)
 const [aberto,abrir]=useState(false)
 const [empresa,selecionar]=useState("")
 const ausentes=fichas.reduce((n,f)=>n+f.faltas.length,0)
 const completude=fichas.length?Math.round(100*(1-ausentes/(6*fichas.length))):0
 return <section aria-label="Central de enriquecimento" className="rounded-2xl bg-superficie border border-linha p-4 sm:p-5 space-y-4 text-sm">
  <div className="flex flex-wrap gap-2 items-center justify-between">
   <h2 className="text-xl">Central de enriquecimento</h2>
   <button className="text-info font-semibold underline underline-offset-4 disabled:no-underline" disabled={!pendentes} onClick={mostrarPendentes}>{pendentes} pendentes ↓</button>
  </div>
  <p className="text-tinta-2"><b className="text-tinta">{completude}% de completude</b> · {ausentes} campos essenciais ausentes · {pesquisadas.length} empresas pesquisadas</p>
  {historico?<p>Consulta histórica · <a className="underline text-info" href="?">Voltar à campanha atual</a></p>:<>
   <div className="flex flex-wrap gap-2">
    <button className={botao+" bg-[#102d29] text-white"} disabled={bloqueada||!pendentes} onClick={()=>executar("pendentes")}>Enriquecer pendentes ({pendentes})</button>
    <button className={botao} disabled={bloqueada||!selecionadas} onClick={()=>executar("selecionados")}>Enriquecer selecionados ({selecionadas})</button>
    {e?.status==="ATIVA"&&<button className={botao} disabled={ocupada} onClick={()=>executar("pausar")}><Pause size={16}/>Pausar</button>}
    {e?.status==="PAUSADA"&&<button className={botao} disabled={ocupada} onClick={()=>executar("retomar")}><Play size={16}/>Retomar</button>}
    {e?.status==="PAUSADA"&&<button className={botao} disabled={ocupada} onClick={()=>executar("cancelar")}>Cancelar lote</button>}
   </div>
   {falha&&<p role="alert" className="text-alerta">Falha ao consultar ou processar a fila. <button className="underline" disabled={ocupada} onClick={()=>executar("estado")}>Verificar novamente</button></p>}
   {e&&<div className="bg-rebaixo p-3 rounded-xl space-y-2">
    <div className="flex flex-wrap gap-2 justify-between">
     <b aria-live="polite">{estados[e.status]??e.status} · {e.feitos} de {e.total}</b>
     <span>Custo acumulado do lote · {valor(e.centavos)} · {e.tokens} tokens</span>
    </div>
    <progress aria-label="Progresso da pesquisa" className="block h-2 w-full accent-ok" value={e.feitos} max={e.total||1}/>
    {e.status==="ATIVA"&&<p>Deixe esta tela aberta para avançar. Ao voltar, a fila continua de onde parou.</p>}
    {!!e.erros.length&&<details className="text-alerta [overflow-wrap:anywhere]"><summary className="cursor-pointer">{e.erros.length} falha(s) · Ver motivos</summary>
     <ul>{e.erros.map((erro,i)=><li key={i}>{erro}</li>)}</ul>
    </details>}
   </div>}
  </>}
  <details onToggle={ev=>abrir(ev.currentTarget.open)}>
   <summary className="cursor-pointer font-semibold">Histórico de pesquisas por empresa</summary>
   <p className="text-tinta-2 my-2">Última pesquisa de cada empresa nesta execução. Consulte as anteriores no histórico de execuções.</p>
   {aberto&&<div className="max-h-64 overflow-auto">
    {pesquisadas.length?pesquisadas.map(f=><details key={f.id} name="pesquisa" onToggle={ev=>{if(ev.currentTarget.open)selecionar(f.id)}} className="border-t border-linha py-2 [overflow-wrap:anywhere]">
      <summary className="cursor-pointer">{f.nome} · {f.enriquecimento!.data} · {f.enriquecimento!.anterior} → {f.score}</summary>
      {empresa===f.id&&<Pesquisa ficha={f} pesquisa={f.enriquecimento!}/>}
    </details>):"Nenhuma pesquisa disponível."}
   </div>}
  </details>
 </section>
}

export function Pesquisa({ficha,pesquisa:p}:{ficha:Linha,pesquisa:PesquisaS2}){
 const a=p.analise
 return <div className="space-y-3 mt-3 border-t border-linha pt-3">
  <p><b>Score {p.anterior} → {ficha.score}</b> · Pesquisa de {p.data}{p.reutilizado?" · Pesquisa reaproveitada":""}</p>
  <p>{p.alterados.length?"Campos atualizados · "+p.alterados.join(", "):"Sem alterações nos campos."}</p>
  <p>{a.diagnostico}</p>
  <details>
   <summary className="cursor-pointer font-semibold">Fontes e evidências ({p.evidencias.length})</summary>
   <ul className="grid gap-2 sm:grid-cols-2 mt-2">{p.evidencias.map((ev,i)=>
    <li className="border border-linha bg-superficie p-3 rounded-lg" key={i}>
     <b>{ev.campo}</b> · {ev.valor}
     <p className={ev.status==="VALIDADO"?"text-ok":"text-alerta"}>{ev.status} · {ev.confianca}% de confiança</p>
     {ev.data} · {/^https?:\/\//i.test(ev.url)?<a className="text-info underline" target="_blank" rel="noreferrer" href={ev.url}>{ev.fonte} ↗</a>:ev.fonte}
    </li>)}</ul>
  </details>
  <details>
   <summary className="cursor-pointer font-semibold">Inteligência comercial</summary>
   <p className="my-2">{a.briefing}</p>
   <dl className="grid gap-2 sm:grid-cols-2">{Object.entries({"Oportunidades":a.oportunidades,"Diferenciais":a.diferenciais,"Argumentos":a.argumentos,"Possíveis objeções":a.objecoes,"Perfil visual":[a.visual]}).map(([titulo,itens])=>
    <div key={titulo}><dt className="font-semibold">{titulo}</dt><dd>{itens.join(" · ")||"Sem evidências"}</dd></div>)}</dl>
   {a.consumo.map(c=><p key={c.agente} className="text-xs text-tinta-2 mt-2">{c.agente} · {c.tokens} tokens · {valor(c.centavos)}</p>)}
  </details>
 </div>
}
