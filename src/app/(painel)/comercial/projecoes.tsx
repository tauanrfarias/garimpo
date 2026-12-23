import Link from "next/link";
import { db } from "@/lib/db";
import { brl } from "@/lib/etapas";
import { fase, metaInicial, opcoes } from "@/lib/precos";
import { filtrar, resultados, projetar, coincide, type Lead } from "@/lib/comercial";
import { cruzar, locais, historico } from "@/lib/campanha-local";

export type Filtros = { nome?:string; segmento?:string; plano?:string };

export async function Projecoes({ nome="", segmento="", plano="" }:Filtros) {
  const [negocios,pagas] = await Promise.all([
    db.negocio.findMany({include:historico}),
    db.cobranca.aggregate({where:{status:"PAGA"},_sum:{valor:true}})
  ]);
  const geral=resultados(negocios,pagas._sum.valor??0,metaInicial);
  const fichas = locais();
  const estimar = cruzar(fichas);
  const base: (Lead & {id?:string})[] = [...negocios,...fichas.filter(f=>!negocios.some(n=>coincide(f,n)))];
  const linhas = base.flatMap(n=>{
    const e = estimar(n);
    if (!e || !filtrar(n,e,{plano,nome,segmento})) return [];
    return [{...e,n}];
  });
  const p = projetar(linhas);
  const metricas = [
    ["Implantação",p.implantacao],["Implantação mínima",p.minima],["Recorrência mensal",p.mensal],
    ["Recorrência anual",p.anual],["Potencial em 12 meses",p.potencial],
    ["Implantação média",p.mediaImplantacao],["Mensalidade média",p.mediaMensal],
  ] as const;
  return <>
    <section className="caixa p-5 space-y-3">
      <h2 className="text-xl">Resultados gerais · {fase}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <p>Clientes fechados<strong className="block text-xl">{geral.clientes} / {metaInicial??"meta pendente"}</strong></p>
        <p>Valor fechado informado ({geral.informados})<strong className="block text-xl">{geral.informados?brl(geral.valorFechado):"—"}</strong></p>
        <p>Cobranças pagas<strong className="block text-xl text-ok">{brl(geral.pagamentos)}</strong></p>
      </div>
      {geral.revisar && <p role="status">Meta atingida. Solicite revisão humana e mantenha a tabela vigente.</p>}
    </section>
    <section className="caixa p-5 space-y-4">
      <h2 className="text-xl">Projeções internas</h2>
      <form className="grid gap-2 md:grid-cols-4">
        <input className="campo" aria-label="Nome" name="nome" placeholder="Nome" defaultValue={nome}/>
        <input className="campo" aria-label="Segmento" name="segmento" placeholder="Segmento" defaultValue={segmento}/>
        <select className="campo" aria-label="Plano" name="plano" defaultValue={plano}>
          <option value="">Todos os planos</option>{opcoes.map(o=><option key={o}>{o}</option>)}
        </select>
        <button className="btn btn-acao">Filtrar projeções</button>
      </form>
      <div className="flex flex-wrap gap-3 text-sm">{opcoes.map(o=><span key={o}>{o} · {p.quantidades[o]}</span>)}</div>
      <p className="text-sm text-tinta-2">{p.precificados} de {linhas.length} com preço. Orçamentos separados e planos sem valores aprovados ficam fora das somas. Projeções não geram cobranças.</p>
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">{metricas.map(([rotulo,v])=>
        <div key={rotulo} className="rounded-xl bg-rebaixo p-3"><dt className="text-sm">{rotulo}</dt>
          <dd className="num font-semibold">{p.precificados && v!==null?brl(v):"—"}</dd></div>)}</dl>
      <details><summary className="cursor-pointer">Ver fichas ({linhas.length})</summary>
        {linhas.map(({n,plano,motivo,valores},i)=><article key={n.id??i} className="py-3 border-b border-linha text-sm">
          <strong>{n.id?<Link className="link" href={"/negocios/"+n.id}>{n.nome}</Link>:n.nome}</strong> · {n.id?"Banco":"Campanha Campinas/SP"} · {n.categoria}
          <p>{plano}{plano==="Premium"?" · validar com responsável":""} {valores && " · "+brl(valores.implantacao)+" + "+brl(valores.mensalidade)+"/mês"}</p>
          <p className="text-tinta-2">{motivo}</p>
        </article>)}
      </details>
    </section>
  </>;
}
