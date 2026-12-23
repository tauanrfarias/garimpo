import test from "node:test"
import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
import {DatabaseSync} from "node:sqlite"
import {mkdtempSync,writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {PrismaBetterSqlite3} from "@prisma/adapter-better-sqlite3"
import {PrismaClient} from "../src/generated/prisma/client"
import {executar} from "../src/lib/campanhas/persistir"
import {segmentos} from "../src/lib/campanhas/config"
import {avaliar} from "../src/lib/campanhas/motor"
import {analisar,contratoAnalise,ResearchAgent,type ModeloOpcional} from "../src/lib/campanhas/agentes"
import {prepararContexto} from "../src/lib/campanhas/contratos"
import * as fila from "../src/lib/campanhas/fila"
import {fontesLocais} from "../src/lib/campanhas/fontes-locais"
import {carregar,processar} from "../src/lib/campanhas/orquestrar"
import {campanha} from "../src/lib/campanhas/config"
import type {Evidencia} from "../src/lib/campanhas/tipos-s2"

const dia="2026-01-01"
const base={nome:"Teste",segmento:segmentos[0],endereco:"Rua A, 2 - Centro, Campinas - SP",
 placeId:"a",telefone:"(19) 99999-3333",origens:["0"],totalAvaliacoes:null,nota:4.8,site:null,
 linkMaps:null,latitude:null,longitude:null,categoria:null}
const lead={...avaliar(base,dia),id:"a"}
const prova:Evidencia={campo:"totalAvaliacoes",valor:"50",fonte:"Referência",url:"https://example.org/ficha",
 data:dia,confianca:90,status:"VALIDADO"}

test("capturas locais exigem identidade exata e distinguem coleta de atividade",()=>{
 const dir=mkdtempSync(join(tmpdir(),"fontes-"))
 const url="https://example.org/perfil"
 writeFileSync(join(dir,"fichas.json"),JSON.stringify({a:{url,body:"4,8 (52)\nDo proprietário\n12 de jan. de 2025"}}))
 writeFileSync(join(dir,"0.cards.json"),JSON.stringify([{link:url+"!1sabc!2",text:"4,8 (999)"}]))
 const provas=fontesLocais(dir,{...lead,coleta:dia})
 assert.deepEqual(provas.filter(e=>e.campo==="totalAvaliacoes").map(e=>e.valor),["52"])
 const atividade=provas.find(e=>e.campo==="atividade")
 assert.equal(atividade?.valor,"2025-01-12")
 assert.equal(atividade?.data,dia)
 assert.equal(atividade?.url,url)
})

test("complemento validado é idempotente e conserva o dado divergente para revisão",async()=>{
 const {aplicar}=await import("../src/lib/campanhas/enriquecer")
 const entrada=structuredClone(lead)
 const a=aplicar(entrada,[prova,{...prova,campo:"nota",valor:"3.9"}])
 assert.equal(a.ficha.totalAvaliacoes,50)
 assert.equal(a.ficha.nota,4.8)
 assert.ok(a.evidencias.some(e=>e.campo==="nota"&&e.status==="DIVERGENTE"))
 assert.ok(a.alterados.includes("totalAvaliacoes"))
 assert.deepEqual(aplicar(a.ficha,[prova]).alterados,[])
 assert.deepEqual(entrada,lead)
})

test("fonte inadequada, baixa confiança e informação pendente não promovem valores",async()=>{
 const {aplicar}=await import("../src/lib/campanhas/enriquecer")
 const invalidas:Evidencia[]=[{...prova,confianca:79},{...prova,url:"file:///arquivo"},
  {...prova,status:"PENDENTE"},{...prova,status:"DIVERGENTE"},{...prova,data:"2099-01-01"}]
 for(const e of invalidas){
   const {ficha}=aplicar(structuredClone(lead),[e])
   assert.equal(ficha.totalAvaliacoes,null)
   assert.equal(ficha.presenca,"UNKNOWN")
   assert.equal(ficha.whatsapp,null)
 }
})

test("ResearchAgent limita a consulta ao achado solicitado e às fontes públicas validadas",async()=>{
 const contexto=prepararContexto("exec",lead)
 const pesquisa=await new ResearchAgent().executar(contexto,async id=>{
  assert.equal(id,lead.id)
  return [prova,{...prova,status:"PENDENTE"},{...prova,url:"file:///arquivo"}]
 })
 assert.equal(pesquisa.evidencias.length,1)
 assert.equal(pesquisa.evidencias[0].fonte,prova.url)
 assert.equal(pesquisa.evidencias[0].data,dia)
 await assert.rejects(new ResearchAgent().executar({...contexto,achadoId:""},async()=>[]))
})

test("análise local determinística, sem créditos, rejeita score injetado e custo negativo",async()=>{
 const r=await analisar("exec",lead,[prova])
 assert.deepEqual(r,await analisar("exec",lead,[prova]))
 assert.deepEqual(r.consumo.map(c=>c.agente),["ResearchAgent","CommercialIntelligenceAgent"])
 assert.ok(r.consumo.every(c=>!c.tokens&&!c.centavos))
 assert.equal(contratoAnalise.safeParse({...r,score:100}).success,false)
 assert.equal(contratoAnalise.safeParse({...r,consumo:r.consumo.map(c=>({...c,centavos:-1}))}).success,false)
})

test("modelo simulado exige autorização, verba e reserva. Resposta inválida mantém a análise local",async()=>{
 const local=await analisar("exec",lead,[])
 const chamadas:string[]=[]
 const modelo:ModeloOpcional={autorizado:false,tokensPorExecucao:100,centavosPorLead:5,centavosPorCampanha:20,
   async reservar(){chamadas.push("reserva");return true},
   async sugerir(ctx){
     chamadas.push(Object.keys(ctx).sort().join(","))
     return {texto:'{"score":100}',tokensEntrada:5,tokensSaida:2,cortada:false,centavos:1}
   }}
 await analisar("exec",lead,[],modelo)
 await analisar("exec",lead,[],{...modelo,autorizado:true,centavosPorCampanha:0})
 await analisar("exec",lead,[],{...modelo,autorizado:true,reservar:async()=>false})
 assert.deepEqual(chamadas,[])
 const resultado=await analisar("exec",lead,[],{...modelo,autorizado:true})
 assert.deepEqual(chamadas,["reserva","beneficio,presenca,segmento"])
 assert.deepEqual({...resultado,consumo:local.consumo},local)
 assert.equal(resultado.consumo[1].tokens,7)
 assert.equal(resultado.consumo[1].centavos,1)
})

test("SQLite isolado recupera fila interrompida com exclusão mútua, limite, cache e histórico",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"fila-"))
 const path=join(dir,"teste.db")
 writeFileSync(join(dir,"0.json"),JSON.stringify({tipo:"marcenaria móveis planejados",
  lugares:[base,{...base,nome:"Outra",placeId:"b",telefone:null}]}))
 const sql=execFileSync(process.execPath,["node_modules/prisma/build/index.js","migrate","diff",
   "--from-empty","--to-schema","prisma/schema.prisma","--script"],
   {encoding:"utf8",env:{...process.env,DATABASE_URL:"file:"+path}})
 const sqlite=new DatabaseSync(path)
 sqlite.exec(sql)
 sqlite.close()
 const conectar=()=>new PrismaClient({adapter:new PrismaBetterSqlite3({url:"file:"+path})})
 let db=conectar()
 try{
  const origem=await executar(db,dir,dia)
  assert.ok(origem.id)
  const [a,b]=origem.fichas.map(f=>f.id)
  await assert.rejects(fila.iniciarFila(db,origem.id,["fora"]))
  const id=await fila.iniciarFila(db,origem.id,[a,b,a])
  assert.equal(await fila.iniciarFila(db,origem.id,[a]),id)
  assert.equal((await fila.lerFila(db,id))?.itens.length,2)
  const antigo=await fila.proxima(db,id)
  assert.ok(antigo)
  assert.equal(antigo.achadoId,a)
  await fila.pausar(db,id)
  await db.$disconnect()
  db=conectar()
  assert.equal(await fila.proxima(db,id),null)
  await db.itemPesquisa.updateMany({where:{filaId:id,achadoId:a},data:{validade:new Date(0)}})
  await fila.retomar(db,id)
  const atual=await fila.proxima(db,id)
  assert.ok(atual)
  assert.equal(atual.achadoId,a)
  assert.notEqual(atual.token,antigo.token)
  await fila.concluirItem(db,id,antigo.token,"inválido","chave")
  assert.equal(await fila.cache(db,"chave"),null)
  await fila.concluirItem(db,id,atual.token,"confirmado","chave")
  assert.equal(await fila.cache(db,"chave"),"confirmado")
  for(let i=0;i<2;i++){
   const proximo=await fila.proxima(db,id)
   assert.ok(proximo)
   assert.equal(proximo.achadoId,b)
   assert.equal(await fila.proxima(db,id),null)
   await fila.falharItem(db,id,proximo.token,"fonte indisponível")
  }
  const final=await fila.lerFila(db,id)
  assert.ok(final)
  assert.equal(final.status,"PRONTA")
  assert.deepEqual(final.itens.map(i=>[i.status,i.tentativas]),[["OK",2],["ERRO",2]])
  assert.equal(final.itens[1].erro,"fonte indisponível")
  const destino=await executar(db,dir,dia)
  assert.ok(destino.id)
  await fila.concluirFila(db,id,destino.id)
  assert.notEqual(await fila.iniciarFila(db,destino.id,[a]),id)
  assert.equal((await fila.lerFila(db,id))?.execucaoId,destino.id)
  assert.equal(await fila.cache(db,"chave"),"confirmado")
  await db.execucao.update({where:{id:destino.id},data:{status:"CONCLUÍDA"}})
  writeFileSync(join(dir,"evidencias-s2.json"),JSON.stringify({a:[prova,{...prova,campo:"presenca",valor:"SOCIAL_ONLY"}]}))
  const avancar=()=>processar(db,"avancar",undefined,dir)
  const concluida=await avancar()
  assert.equal(concluida?.status,"CONCLUIDA")
  assert.equal(concluida?.erros.length,0)
  const primeira=(await carregar(db)).fichas.find(x=>x.id===a)!
  assert.equal(primeira.totalAvaliacoes,50)
  assert.equal(primeira.decisao,"SELECIONADO")
  assert.equal(primeira.enriquecimento?.reutilizado,false)
  assert.equal((await avancar())?.execucaoId,concluida?.execucaoId)
  await processar(db,"selecionados",undefined,dir)
  await avancar()
  const repetida=(await carregar(db)).fichas.find(x=>x.id===a)!
  assert.equal(repetida.score,primeira.score)
  assert.equal(repetida.enriquecimento?.reutilizado,true)
  assert.deepEqual(repetida.enriquecimento?.alterados,[])
  assert.equal((await executar(db,dir,campanha.coleta,true)).fichas.find(x=>x.placeId==="a")?.score,primeira.score)
 }finally{await db.$disconnect()}
})
