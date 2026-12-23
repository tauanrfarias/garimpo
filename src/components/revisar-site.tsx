"use client";

import { useState, useTransition } from "react";
import { pesquisarSite, salvarRevisao } from "@/acoes/revisar-site";
import type { Pista } from "@/lib/oportunidades";
import { estados, temSiteProprio } from "@/lib/site";

export function RevisarSite({pista:p}:{pista:Pista}) {
  const [estado,mudar]=useState(p.revisao?.estado??"pendente");
  const [aviso,informar]=useState("");
  const [links,listar]=useState<{url:string}[]>([]);
  const [ocupado,iniciar]=useTransition();
  function consultar(via:"instagram"|"serper"){
    iniciar(async()=>{
      const r=await pesquisarSite(p.id,via);
      informar(r.aviso);
      listar(r.links);
    });
  }
  return <details className="my-2 text-sm" onClick={e=>e.stopPropagation()}>
    <summary>Revisão · {estados[p.revisao?.estado??"pendente"]}</summary>
    <div className="flex flex-wrap gap-2 my-2">
      <a className="link" target="_blank" rel="noreferrer" href={"https://www.google.com/search?q="+encodeURIComponent([p.nome,p.cidade,"site oficial"].join(" "))}>Pesquisar manualmente ↗</a>
      <button className="btn btn-linha btn-sm" disabled={ocupado} onClick={()=>consultar("instagram")}>Consultar bio</button>
      <button className="btn btn-linha btn-sm" disabled={ocupado} onClick={()=>consultar("serper")}>Consultar Serper (usa crédito)</button>
    </div>
    <p role="status">{ocupado?"Aguarde…":aviso}</p>
    {links.map(l=><a key={l.url} className="link block break-all" target="_blank" rel="noreferrer" href={l.url}>{l.url}</a>)}
    <form className="space-y-2 mt-2" action={f=>iniciar(async()=>informar(await salvarRevisao(p.id,f)))}>
      <select className="campo" aria-label="Estado da página" name="estado" value={estado} onChange={e=>mudar(e.target.value as typeof estado)}>
        {Object.entries(estados).map(([v,t])=><option key={v} value={v}>{t}</option>)}
      </select>
      {estado!=="ausente" && estado!=="pendente" && <input className="campo" aria-label="URL revisada" name="url" placeholder="URL revisada" required defaultValue={temSiteProprio(p.site)?p.site??"":""}/>}
      <select className="campo" name="fonte" aria-label="Fonte" defaultValue={p.revisao?.fonte}>
        {["manual","maps","instagram","google","serper"].map(f=><option key={f}>{f}</option>)}
      </select>
      <textarea className="campo" aria-label="Justificativa" placeholder="Justificativa" name="justificativa" required defaultValue={p.revisao?.justificativa}/>
      <button className="btn btn-acao btn-sm" disabled={ocupado}>Salvar revisão</button>
    </form>
  </details>;
}
