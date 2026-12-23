import assert from "node:assert/strict"
import {randomUUID} from "node:crypto"
import {writeFileSync,mkdirSync} from "node:fs"
import {carregar,processar} from "../src/lib/campanhas/orquestrar"
import * as fila from "../src/lib/campanhas/fila"
if(process.env.DATABASE_URL!=="file:./dados/m02.db")throw Error("Requer cópia de teste m02.db")
process.env.GARIMPO_MODO="SIMULATION"
const {db}=await import("../src/lib/db")
const dir="dados/missao02"
mkdirSync(dir,{recursive:true})
try{
 if(process.argv.includes("--escala")){
 const {id,fichas}=await carregar(db)
 const ids=fichas.filter(f=>f.decisao==="PENDENTE").slice(0,20).map(f=>f.id)
 assert.equal(ids.length,20)
 const lote=await fila.iniciarFila(db,id,[...ids,...ids])
 const [a,b]=await Promise.all([fila.proxima(db,lote),fila.proxima(db,lote)])
 assert(a&&b&&a.achadoId!==b.achadoId)
 await fila.pausar(db,lote)
 await fila.cancelarFila(db,lote)
 await fila.concluirItem(db,lote,a.token,"tardio","tardio")
 assert.equal(await fila.cache(db,"tardio"),null)
 const medidas=[]
 for(let i=0;i<2;i++){
 const inicio=performance.now()
 const exec=await fila.iniciarFila(db,(await carregar(db)).id,ids)
 assert.equal(await fila.iniciarFila(db,id,ids),exec)
 if(!i){
 const item=await fila.proxima(db,exec)
 await fila.falharItem(db,exec,item!.token,"interrupção simulada")
 }
 for(let j=0;j<5;j++)if((await processar(db,"avancar"))?.status==="CONCLUIDA")break
 const fim=await fila.lerFila(db,exec)
 assert.equal(fim?.status,"CONCLUIDA")
 assert.equal(fim.itens.length,20)
 let hits=0
 for(const item of fim.itens){
 const f=JSON.parse(item.resultado!)
 assert.equal(f.id,item.achadoId)
 if(f.enriquecimento.reutilizado)hits++
 for(const c of f.enriquecimento.analise.consumo)assert.equal(c.centavos+c.tokens,0)
 }
 medidas.push({ms:Math.round(performance.now()-inicio),hits,tentativas:fim.itens.reduce((n,x)=>n+x.tentativas,0)})
 }
 console.log(medidas)
 writeFileSync(dir+"/escala.json",JSON.stringify(medidas))
 }else{
 const pages=await import("../src/lib/cloudflare-pages")
 assert.equal(await pages.configPages(),null)
 const urls=new Set()
 for(const slug of ["rg","bianchi","mil-sol","excellence"]){
 const id=randomUUID()
 process.env.GARIMPO_ESTATICO_ID=id
 process.env.GARIMPO_DIST_SITE=slug==="rg"?"previas/rg-campinas":dir+"/"+slug+"/dist"
 await db.previa.create({data:{id,slug:id,expiraEm:new Date(Date.now()+86400000),negocio:{create:{nome:slug}},modelo:{create:{nome:slug,slug:id,html:"<body>Teste</body>"}}}})
 await assert.rejects(pages.publicarPrevia(id))
 await pages.aprovarPrevia(id)
 const {link}=await pages.publicarPrevia(id)
 assert(link.endsWith(".invalid")&&!urls.has(link))
 urls.add(link)
 await pages.renovarPrevia(id,2)
 await pages.tirarPreviaDoAr(id)
 await pages.publicarPrevia(id)
 await db.previa.update({where:{id},data:{expiraEm:new Date(0)}})
 await assert.rejects(pages.publicarPrevia(id))
 await pages.tirarPreviaDoAr(id)
 assert.equal(await db.deployPrevia.count({where:{previaId:id,status:"RETIRADO"}}),2)
 console.log(slug,"Pages SIMULATION OK")
 }
 }
}finally{await db.$disconnect()}
