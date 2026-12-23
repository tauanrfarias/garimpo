import {readFileSync, readdirSync} from "node:fs"
import {join} from "node:path"
import {z} from "zod"
import {campanha,segmentos,pesos} from "./config"
import type {Entrada} from "./motor"
import {normalizarNumero} from "../telefone"

const str=z.string().nullish().transform(v=>v??null)
const numero=z.number().nullish().transform(v=>v??null)
const local=z.object({nome:z.string().trim().min(1),placeId:z.string().min(1),endereco:str,telefone:str,
 site:str,linkMaps:str,categoria:str,latitude:numero,longitude:numero,nota:z.number().min(0).max(5).nullish().transform(v=>v??null),
 totalAvaliacoes:z.int().nonnegative().nullish().transform(v=>v??null)})
const url=z.url({protocol:/^https?$/})
const revisao=z.object({
 fonte:url,presenca:z.enum(Object.keys(pesos.digital) as [keyof typeof pesos.digital]).optional(),
 whatsapp:z.string().optional(),website:url.optional(),email:z.email().optional(),atividade:z.iso.date().optional(),
 observacao:z.string().optional(),impedimento:z.string().optional(),verificado:z.iso.date()
})
export function importar(dir:string){
 const alertas:string[]=[], lista:Entrada[]=[]
 const ler=(nome:string)=>JSON.parse(readFileSync(join(dir,nome),"utf8"))
 function auxiliar<T>(arquivo:string,schema:z.ZodType<T>,padrao:T):T{
  try{return schema.parse(ler(arquivo))}catch{alertas.push(arquivo+" ausente ou inválido");return padrao}
 }
 const fontes=auxiliar("fontes.json",z.array(z.unknown()),[])
 const pesquisa=auxiliar("revisao-s1.json",z.record(z.string(),z.unknown()),{})
 const nomes=readdirSync(dir)
 arquivos: for(const [i,id] of campanha.arquivos.entries()){
   const segmento=segmentos.find(s=>s.id===id&&s.ativo)
   if(!segmento)continue
   const arquivo=i+".json"
   try{
    if(!nomes.includes(arquivo))throw Error()
    const lote=z.object({tipo:z.string(),lugares:z.array(z.unknown())}).parse(ler(arquivo))
    if(!segmento.termos.some(t=>t.toLowerCase()===lote.tipo.toLowerCase()))throw Error()
    for(const [n,bruto] of lote.lugares.entries()){
      if(lista.length>=campanha.maxRawCandidates){alertas.push("Limite bruto atingido");break arquivos}
      const r=local.safeParse(bruto)
      if(!r.success){alertas.push(arquivo+" linha "+(n+1)+" inválida");continue}
      const l=r.data
      const p=revisao.optional().safeParse(pesquisa[l.placeId]).data
      if(!p && Object.hasOwn(pesquisa,l.placeId))alertas.push("Revisão inválida "+l.placeId)
      if(p?.whatsapp && l.telefone && normalizarNumero(p.whatsapp)!==normalizarNumero(l.telefone)){alertas.push("Revisar WhatsApp "+l.placeId);delete p.whatsapp}
      const categoria=l.categoria??""
      const publico=/dentista|odontol|maxilofacial/i.test(categoria)?(/implant/i.test(l.nome)?"implantes":"odonto"):
       /^designer de interiores/i.test(categoria)?"interiores":
       /^construtora/i.test(categoria)?"construcao":
       /^arquiteto/i.test(categoria)?"arquitetura":id
      const alvo=segmentos.find(s=>s.id===publico)
      if(alvo?.ativo)lista.push({...l,segmento:alvo,pesquisa:p,origens:[arquivo+"#"+n+" · "+lote.tipo]})
    }
   }catch{alertas.push(arquivo+" ausente, inválido ou termo divergente")}
 }
 for(const item of fontes){
   const dado=z.tuple([z.string().trim().min(3),z.int().nonnegative(),url]).safeParse(item)
   if(!dado.success){alertas.push("Registro inválido em fontes.json");continue}
   const [nome,n,fonte]=dado.data
   const matches=lista.filter(x=>x.nome.includes(nome))
   if(matches.length!==1){alertas.push("Fonte ambígua ou sem vínculo: "+nome);continue}
   if(matches[0].totalAvaliacoes==null){matches[0].totalAvaliacoes=n;matches[0].fonteVolume=fonte}
 }
 return {lista,alertas}
}

