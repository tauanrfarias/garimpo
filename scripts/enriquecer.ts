import {PrismaBetterSqlite3} from "@prisma/adapter-better-sqlite3"
import {PrismaPg} from "@prisma/adapter-pg"
import {PrismaClient} from "../src/generated/prisma/client"
import {mkdirSync,writeFileSync} from "node:fs"
import {acoes,processar,carregar} from "../src/lib/campanhas/orquestrar"
import {campanha} from "../src/lib/campanhas/config"
import {csv} from "../src/lib/campanhas/relatorio"

try{process.loadEnvFile()}catch{/* instalação local */}
const url=process.env.DATABASE_URL||"file:./dados/garimpo.db"
const adapter=url.startsWith("file:")?new PrismaBetterSqlite3({url}):new PrismaPg({connectionString:url})
const db=new PrismaClient({adapter})
try{
 const [modo="pendentes",id]=process.argv.slice(2)
 const limite=Number(process.env.GARIMPO_LIMITE??campanha.maxRawCandidates)
 let lote=await processar(db,acoes.parse(modo),id,"triagem-campinas",limite)
 while(lote&&["PRONTA","ATIVA"].includes(lote.status)&&!["estado","pausar"].includes(modo)){
  const antes=lote.feitos
  lote=await processar(db,"avancar")
  if(lote&&lote.feitos===antes)await new Promise(r=>setTimeout(r,1000))
 }
 console.log(lote)
 if(lote?.erros.length)process.exitCode=1
 if(lote?.execucaoId){
  const {id,fichas}=await carregar(db,lote.execucaoId)
  const top=fichas.filter(f=>f.decisao==="SELECIONADO")
  console.table(top.map(f=>({nome:f.nome.slice(0,35),score:f.score,presenca:f.presenca})))
   const dir="dados/campanhas/"+id
   mkdirSync(dir,{recursive:true})
   for(const [nome,rows] of [["ranking",top],["todos",fichas]] as const){
     writeFileSync(dir+"/"+nome+".csv",csv(rows))
     writeFileSync(dir+"/"+nome+".json",JSON.stringify(rows,null,2))
   }
   console.log(dir)
 }
}finally{await db.$disconnect()}
