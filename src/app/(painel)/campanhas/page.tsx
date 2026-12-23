import {exigirUsuario} from "@/lib/sessao"
import {consultar} from "@/lib/campanhas/consulta"
import {Central} from "@/components/central-campanhas"

export const metadata={title:"Campanhas",robots:{index:false,follow:false}}
export default async function Pagina({searchParams}:{searchParams:Promise<{execucao?:string}>}){
 await exigirUsuario()
 const {id,historico,dados,fichas,meta}=await consultar((await searchParams).execucao)
 const atual=historico.find(h=>h.id===id)
 const data=(valor:Date)=>valor.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><h1 className="text-3xl tracking-tight">Campinas, SP</h1>
    <p className="text-tinta-2 text-sm">Landing pages locais · Validação interna · Envios desativados</p>
    {atual&&<p className="text-sm mt-2">Execução de {data(atual.inicio)} · {atual.status}</p>}
   </div>
   <details className="w-full sm:w-auto bg-superficie rounded-xl border border-linha p-3 text-sm">
    <summary className="cursor-pointer font-semibold">Histórico de execuções ({historico.length})</summary>
    <nav aria-label="Execuções recentes" className="mt-2 max-h-64 overflow-auto">
     {historico.map(h=><a key={h.id} href={"?execucao="+h.id} aria-current={id===h.id?"page":undefined} className={"block py-3 hover:underline "+(id===h.id?"font-bold underline":"")}>
       {data(h.inicio)} · {h.status} {h.erro}
     </a>)}
    </nav>
   </details>
  </div>
  {dados?<Central key={id} fichas={fichas} dados={dados} meta={meta}/>:<p>Sem dados para esta execução. Confira o histórico ou execute <code>npm run campinas</code>.</p>}
 </div>
}
