import {createHash} from "node:crypto"
import {existsSync,readFileSync} from "node:fs"
import {join} from "node:path"
import {z} from "zod"
import type {PrismaClient} from "../../generated/prisma/client"
import * as fila from "./fila"
import {campanha,pesos} from "./config"
import {executar} from "./persistir"
import {analisar,contratoAnalise} from "./agentes"
import {aplicar,evidencia} from "./enriquecer"
import {fontesLocais} from "./fontes-locais"
import type {Linha} from "./relatorio"
import type {EstadoS2,Evidencia} from "./tipos-s2"

export const acoes=z.enum(["pendentes","selecionados","individual","estado","cancelar","pausar","retomar","avancar"])
const diaLocal=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:campanha.timezone}).format(new Date())
export async function carregar(db:PrismaClient,id?:string){
 const base=await db.execucao.findFirstOrThrow({where:{id,campanhaId:campanha.id,status:"CONCLUÍDA"},
  orderBy:{inicio:"desc"},select:{id:true,resultados:{orderBy:{posicao:"asc"},select:{ficha:true}}}})
 return {id:base.id,fichas:base.resultados.map(x=>JSON.parse(x.ficha) as Linha)}
}
function potencial(f:Linha){
 const ganho=f.presenca==="UNKNOWN"?Math.max(...Object.values(pesos.digital)):0
 const bloqueios=f.bloqueios.filter(v=>v!=="Oportunidade não verificada"&&v!=="Abaixo do corte")
 return f.score+ganho-bloqueios.length*15
}
function resumir(f:NonNullable<Awaited<ReturnType<typeof fila.lerFila>>>):EstadoS2{
 const estado:EstadoS2={id:f.id,status:f.status,total:f.itens.length,feitos:0,erros:[],centavos:0,tokens:0,execucaoId:f.execucaoId}
 for(const i of f.itens){
  if(i.status==="OK"||i.status==="ERRO")estado.feitos++
  if(i.erro)estado.erros.push(i.achadoId+" · "+i.erro)
  if(i.resultado)for(const c of (JSON.parse(i.resultado) as Linha).enriquecimento!.analise.consumo){
   estado.centavos+=c.centavos;estado.tokens+=c.tokens
  }
 }
 return estado
}

async function pesquisar(db:PrismaClient,dir:string,f:Linha,base:string,dia:string){
 const anteriores=f.enriquecimento?.evidencias??[]
 const locais=fontesLocais(dir,{...f,dia}).filter(e=>!anteriores.some(a=>a.campo===e.campo&&a.valor===e.valor))
 const caminho=join(dir,"evidencias-s2.json")
 const adicionais:Evidencia[]=existsSync(caminho)?z.array(evidencia).parse(JSON.parse(readFileSync(caminho,"utf8"))[f.placeId!]??[]):[]
 const {ficha,evidencias,alterados}=aplicar({...f,dia},[...anteriores,...locais,...adicionais])
 const {id,nome,segmento,presenca,nota,totalAvaliacoes,whatsapp,website,faltas}=ficha
 const chave=createHash("sha256").update(JSON.stringify({v:2,id,nome,segmento,presenca,nota,totalAvaliacoes,whatsapp,website,faltas,evidencias})).digest("hex")
 const anterior=await fila.cache(db,chave)
 const analise=anterior?contratoAnalise.parse(JSON.parse(anterior).enriquecimento.analise):
  await analisar(base,ficha,evidencias.slice().sort((a,b)=>Number(b.campo==="servicos")-Number(a.campo==="servicos")))
 if(anterior)for(const c of analise.consumo){c.tokens=0;c.centavos=0}
 ficha.enriquecimento={anterior:f.score,analise,evidencias,alterados,reutilizado:!!anterior,data:dia}
 return {chave,ficha}
}

export async function processar(db:PrismaClient,acao:z.infer<typeof acoes>,achadoId?:string,
 dir="triagem-campinas",limite=campanha.maxRawCandidates):Promise<EstadoS2|null>{
 acoes.parse(acao)
 let atual=await fila.lerFila(db)
 if(["pendentes","selecionados","individual"].includes(acao)){
  if(atual&&!["CANCELADA","CONCLUIDA"].includes(atual.status))return resumir(atual)
  const base=await carregar(db)
  const lista=base.fichas.filter(f=>acao==="individual"?f.id===achadoId:f.decisao===(acao==="pendentes"?"PENDENTE":"SELECIONADO"))
   .sort((a,b)=>Number(!!a.enriquecimento)-Number(!!b.enriquecimento)||potencial(b)-potencial(a))
   .slice(0,z.int().positive().max(campanha.maxRawCandidates).parse(limite))
  const id=await fila.iniciarFila(db,base.id,lista.map(f=>f.id))
  atual=await fila.lerFila(db,id)
 }
 if(!atual)return null
 const {id,baseId}=atual
 if(acao==="estado"||atual.status==="CONCLUIDA")return resumir(atual)
 if(acao==="cancelar")await fila.cancelarFila(db,id)
 if(acao==="pausar")await fila.pausar(db,id)
 if(acao==="retomar")await fila.retomar(db,id)
 if(acao==="avancar"&&["ATIVA","PRONTA"].includes(atual.status)){
  const {fichas}=await carregar(db,baseId)
  const dia=diaLocal()
  for(let i=0;i<12;i++){
   const proximo=await fila.proxima(db,id)
   if(!proximo)break
   const f=fichas.find(x=>x.id===proximo.achadoId)!
   try{
    const {chave,ficha}=await pesquisar(db,dir,f,baseId,dia)
    await fila.concluirItem(db,id,proximo.token,JSON.stringify(ficha),chave)
   }catch(e){
    const motivo=e instanceof z.ZodError?"Contrato inválido em "+e.issues[0].path.join("."):
     e instanceof SyntaxError?"JSON inválido":"Falha ao ler fontes ou gravar análise"
    await fila.falharItem(db,id,proximo.token,f.nome+" · "+motivo)
   }
  }
  const fim=await fila.lerFila(db,id)
  if(fim?.status==="PRONTA"){
   const prontos=new Map(fim.itens.filter(i=>i.resultado).map(i=>[i.achadoId,JSON.parse(i.resultado!) as Linha]))
   const lista=fichas.map(f=>prontos.get(f.id)??f)
   try{await executar(db,dir,dia,false,{lista,filaId:id})}
   catch(e){if((await fila.lerFila(db,id))?.status!=="CONCLUIDA")throw e}
  }
 }
 return resumir((await fila.lerFila(db,id))!)
}
