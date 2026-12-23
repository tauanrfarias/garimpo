import {readFile} from "node:fs/promises"
import {db} from "@/lib/db"
import {carregar} from "@/lib/campanhas/orquestrar"
import {revisar,estatico} from "@/lib/comercial/pacote"

export async function Missao(){
 const base=await carregar(db).catch(()=>null)
 if(!base)return null
 const cards=await Promise.all(["km","bianchi","fr","mil-sol","excellence"].map(async slug=>{
 const pasta="dados/missao02/"+slug+"/"
 const ler=async(nome:string)=>JSON.parse(await readFile(pasta+nome+".json","utf8"))
 const b=await ler("briefing").catch(()=>null)
 if(!b)return null
 const lead=base.fichas.find(f=>f.id===b.id)
 const qa=await ler("qa").catch(()=>null)
 const ok=qa?.ok&&qa.hash===await estatico(pasta+"dist").then(revisar).catch(()=>null)
 const vendas=await ler("vendas").catch(()=>[])
 const metricas=await ler("metricas").catch(()=>null)
 const url="/comercial/local/"+slug+"/"
 return <article key={slug} className="caixa p-4 space-y-3 min-w-0 text-sm [overflow-wrap:anywhere]">
 <h3 className="text-xl">{b.nome} · {lead?.score??"Revisar"}</h3>
 <p>{b.endereco} · {b.telefone}</p>
 <p>{ok?"Build verificado · QA aprovado":"Revisão pendente"} · Sem publicação</p>
 {ok&&<><a href={url+"index.html"} target="_blank" rel="noreferrer" className="link">Abrir prévia local ↗</a>
 <a href={url+"desktop.png"}><img alt={"Desktop de "+b.nome} className="w-full rounded-xl my-3" src={url+"desktop.png"}/></a>
 <a className="link" href={url+"mobile.png"}>Ver celular</a></>}
 <p>Consulte a estimativa individual antes de propor valores.</p>
 <p>Próxima ação · Revisar canais e obter autorização para contato</p>
 <details><summary>Briefing e produção</summary><pre className="whitespace-pre-wrap text-xs">{JSON.stringify({briefing:b,metricas},null,2)}</pre></details>
 {vendas.length>0&&<details><summary>Negociação simulada</summary>{vendas.map((v:{etapa:string,texto:string},i:number)=><p key={i} className="my-2"><b>{v.etapa}</b> {v.texto}</p>)}</details>}
 </article>
 }))
 if(!cards.some(Boolean))return null
 return <section className="space-y-3"><h2 className="text-xl">Campinas · {cards.filter(Boolean).length} oportunidades</h2>
 <p className="text-sm">Produção determinística · 0 chamadas de modelo · 0 tokens · R$ 0 de API</p>
 <div className="grid xl:grid-cols-3 gap-3">{cards}</div></section>
}
