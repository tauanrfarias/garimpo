import test from "node:test"
import {execFileSync} from "node:child_process"
import {DatabaseSync} from "node:sqlite"
import {PrismaBetterSqlite3} from "@prisma/adapter-better-sqlite3"
import {PrismaClient} from "../src/generated/prisma/client"
import {executar} from "../src/lib/campanhas/persistir"
import {prepararContexto,resultadoPesquisa} from "../src/lib/campanhas/contratos"
import assert from "node:assert/strict"
import {mkdtempSync,writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {segmentos} from "../src/lib/campanhas/config"
import {avaliar,coincide,faixa,selecionar,type Entrada} from "../src/lib/campanhas/motor"
import {importar} from "../src/lib/campanhas/importar"
import {csv,resumo} from "../src/lib/campanhas/relatorio"

const dia="2026-12-21"
const base:Entrada={nome:"Teste",segmento:segmentos[0],endereco:"Rua A, 2 - Centro, Campinas - SP",
 placeId:"a",telefone:"(19) 99999-3333",origens:["0"],totalAvaliacoes:100,nota:4.8,site:null,
 linkMaps:null,latitude:null,longitude:null,categoria:null}
const fonte="https://example.org"
const forte:Entrada={...base,pesquisa:{fonte,presenca:"NO_WEBSITE",atividade:dia,whatsapp:"5519999993333"}}
test("fronteiras de classificação",()=>{
 assert.deepEqual([0,59,60,74,75,79,80,89,90,100].map(faixa),["LOW_PRIORITY","LOW_PRIORITY","NURTURING","NURTURING","SILVER","SILVER","GOLD","GOLD","DIAMOND","DIAMOND"])
})
test("sem link e celular não confirmam site ou WhatsApp",()=>{
 const a=avaliar({...base,nota:null,totalAvaliacoes:null},dia)
 assert.equal(a.presenca,"UNKNOWN");assert.equal(a.whatsapp,null);assert.equal(a.score,30)
 assert.ok(a.bloqueios.length)
})
test("site ausente confirmado, quebrado e profissional",()=>{
 assert.equal(avaliar(forte,dia).score,100)
 assert.equal(avaliar({...forte,pesquisa:{...forte.pesquisa,fonte,presenca:"BROKEN_WEBSITE"}},dia).score,98)
 assert.equal(selecionar([{...forte,pesquisa:{...forte.pesquisa,fonte,presenca:"GOOD_WEBSITE"}}],dia)[0].decisao,"EXCLUÍDO")
})
test("limites de volume, reputação e atividade",()=>{
 assert.deepEqual([0,1,9,10,19,20,49,50,99,100].map(totalAvaliacoes=>avaliar({...base,totalAvaliacoes},dia).componentes.volume),[0,2,2,4,4,6,6,8,8,10])
 assert.deepEqual([3.99,4,4.19,4.2,4.49,4.5,4.79,4.8].map(nota=>avaliar({...base,nota},dia).componentes.reputacao),[0,5,5,8,8,12,12,15])
 assert.deepEqual([-1,0,30,31,90,91,180,181].map(n=>avaliar({...base,pesquisa:{fonte,atividade:new Date(Date.parse(dia)-86400000*n).toISOString().slice(0,10)}},dia).componentes.atividade),[0,10,10,7,7,4,4,0])
})
test("telefone normalizado e filiais",()=>{
 const a={...base,placeId:null,endereco:null}
 assert.ok(coincide(a,{...a,telefone:"+55 19 99999-3333"}))
 assert.ok(!coincide(base,{...base,placeId:"b",endereco:"Rua B, Campinas - SP"}))
})
test("nomes semelhantes e contato compartilhado exigem revisão",()=>{
 const r=selecionar([forte,{...forte,nome:"Teste II",placeId:"b"}],dia)
 assert.equal(r.length,2);assert.ok(r.every(x=>x.bloqueios.includes("Telefone compartilhado")))
})
test("reprocessar não muta a entrada nem preenche a meta",()=>{
 const lista=[forte,forte,{...base,placeId:"b",nome:"Outro",telefone:null}]
 const r=selecionar(lista,dia)
 assert.deepEqual(r,selecionar(lista,dia));assert.equal(r.length,2)
 assert.equal(r.filter(x=>x.decisao==="SELECIONADO").length,1)
 assert.equal(forte.origens.length,1)
})
test("empate favorece necessidade digital e preserva reserva",()=>{
 const b:Entrada={...base,nome:"Z",placeId:"b",telefone:"1933331234",pesquisa:{fonte,presenca:"BROKEN_WEBSITE"},nota:4.8}
 const c:Entrada={...forte,nota:4.8,totalAvaliacoes:20,pesquisa:{fonte,presenca:"SOCIAL_ONLY",whatsapp:forte.telefone!}}
 const r=selecionar([c,b],dia,1)
 assert.equal(r[0].score,r[1].score)
 assert.equal(r[0].placeId,b.placeId)
 assert.deepEqual(r.map(x=>x.decisao),["SELECIONADO","RESERVA"])
})
test("a meta de 20 se aplica após ordenar e remover repetições",()=>{
 const grupo:Entrada[]=Array.from({length:25},(_,i)=>({
  ...base,nome:"Empresa "+i,placeId:"exemplo-"+i,telefone:"193333"+String(1000+i),
  nota:i===24?5:4.5,pesquisa:{fonte,presenca:"NO_WEBSITE"}
 }))
 const r=selecionar([...grupo,grupo[0]],dia)
 const d=resumo(r,[])
 assert.equal(r[0].placeId,"exemplo-24")
 assert.deepEqual([d.brutos,d.unicos,d.duplicados,d.elegiveis,d.selecionados],[26,25,1,25,20])
 assert.equal(r.filter(x=>x.decisao==="RESERVA").length,5)
 assert.equal(r[0].score,Object.values(r[0].componentes).reduce((a,b)=>a+b,0))
})
test("restrição comercial prevalece em ambos os sentidos da importação",()=>{
 const veto:Entrada={...base,pesquisa:{fonte,impedimento:"Não contatar"}}
 for(const lista of [[forte,veto],[veto,forte]]){
  const r=selecionar(lista,dia)
  assert.equal(r.length,1)
  assert.equal(r[0].decisao,"EXCLUÍDO")
  assert.ok(r[0].bloqueios.includes("Não contatar"))
 }
})
test("empresa fora da cidade e empresa sem contato não ocupam vaga mesmo com score alto",()=>{
 for(const x of [{...forte,endereco:"Rua X, Valinhos - SP"},{...forte,telefone:null,pesquisa:{...forte.pesquisa!,whatsapp:undefined}}]){
   const [f]=selecionar([x],dia)
   assert.ok(f.score>=75)
   assert.ok(f.bloqueios.length)
   assert.notEqual(f.decisao,"SELECIONADO")
 }
})
test("domínio contraditório ou evidência futura impede pontuar ausência de site",()=>{
 for(const x of [{...forte,site:"https://example.org"},{...forte,pesquisa:{...forte.pesquisa!,verificado:"2027-01-01"}}]){
  const f=avaliar(x,dia)
  assert.equal(f.presenca,"UNKNOWN")
  assert.equal(f.componentes.digital,0)
 }
})
test("WhatsApp só ganha 15 pontos se publicado e consistente com o telefone",()=>{
 assert.equal(avaliar({...base,site:"https://wa.me/5519999993333"},dia).componentes.contato,15)
 assert.equal(avaliar({...base,site:"https://wa.me/5519999994444"},dia).componentes.contato,10)
 assert.equal(avaliar({...base,telefone:null,pesquisa:{fonte,email:"teste@example.org"}},dia).componentes.contato,5)
})
test("falha de fonte parcial não interrompe arquivo válido",()=>{
 const dir=mkdtempSync(join(tmpdir(),"garimpo-test-"))
 writeFileSync(join(dir,"0.json"),JSON.stringify({tipo:"marcenaria móveis planejados",lugares:[base,{}]}))
 writeFileSync(join(dir,"1.json"),"{")
 const {lista,alertas}=importar(dir)
 assert.equal(lista.length,1);assert.ok(alertas.length>=3)
})
test("CSV protege campos de texto contra fórmulas",()=>{
 assert.ok(csv([{...avaliar(base,dia),nome:"=2+2",id:"a"}]).includes("'=2+2"))
})
test("SQLite isolado preserva histórico, achado e dados manuais em reexecução",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"campanha-"))
 const path=join(dir,"teste.db")
 const arquivo=join(dir,"0.json")
 writeFileSync(arquivo,JSON.stringify({tipo:"marcenaria móveis planejados",lugares:[base,base]}))
 const schema=execFileSync(process.execPath,["node_modules/prisma/build/index.js","migrate","diff","--from-empty","--to-schema","prisma/schema.prisma","--script"],{encoding:"utf8",env:{...process.env,DATABASE_URL:"file:"+path}})
 const sqlite=new DatabaseSync(path)
 sqlite.exec(schema);sqlite.close()
 const db=new PrismaClient({adapter:new PrismaBetterSqlite3({url:"file:"+path})})
 try{
   const a=await executar(db,dir,dia)
   await db.achado.update({where:{id:a.fichas[0].id},data:{nome:"Manual"}})
   const b=await executar(db,dir,dia)
   await executar(db,dir,dia,true)
   assert.equal(a.fichas[0].id,b.fichas[0].id)
   assert.equal(await db.achado.count(),1)
   assert.equal((await db.achado.findFirstOrThrow()).nome,"Manual")
   assert.equal(await db.qualificacao.count(),2)
   assert.equal(await db.execucao.count(),2)
   await assert.rejects(executar(db,join(dir,"ausente"),dia))
   assert.equal(await db.execucao.count({where:{status:"FALHOU"}}),1)
 }finally{await db.$disconnect()}
})
test("WhatsApp presente apenas em link não duplica contato",()=>{
 const a={...base,telefone:null,site:"https://wa.me/5519999993333"}
 const b={...a,nome:"Outra",placeId:"b"}
 assert.ok(selecionar([a,b],dia).every(x=>x.bloqueios.includes("Telefone compartilhado")))
})
test("contrato mínimo não compartilha telefone nem aceita alteração do score",()=>{
 const ctx=prepararContexto("r",{...avaliar(forte,dia),id:"id"})
 assert.ok(!("telefone" in ctx))
 const res={versao:1,execucaoId:"r",achadoId:"id",evidencias:[],hipoteses:[]}
 assert.ok(resultadoPesquisa.safeParse(res).success)
 assert.ok(!resultadoPesquisa.safeParse({...res,score:100}).success)
})

