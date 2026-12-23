import {PrismaBetterSqlite3} from "@prisma/adapter-better-sqlite3"
import {PrismaPg} from "@prisma/adapter-pg"
import {PrismaClient} from "../src/generated/prisma/client"
import {mkdirSync,writeFileSync} from "node:fs"
import {executar} from "../src/lib/campanhas/persistir"
import {campanha} from "../src/lib/campanhas/config"
import {csv} from "../src/lib/campanhas/relatorio"

try{process.loadEnvFile()}catch{/* instalação local */}
const url=process.env.DATABASE_URL||"file:./dados/garimpo.db"
const adapter=url.startsWith("file:")?new PrismaBetterSqlite3({url}):new PrismaPg({connectionString:url})
const db=new PrismaClient({adapter})
const dia=new Intl.DateTimeFormat("sv-SE",{timeZone:campanha.timezone}).format(new Date())
try{
 const {id,dados,fichas}=await executar(db,"triagem-campinas",dia,process.argv.includes("--dry-run"))
 console.log(dados)
 const top=fichas.filter(f=>f.decisao==="SELECIONADO")
 console.table(top.map(f=>({nome:f.nome.slice(0,35),score:f.score,confianca:f.confianca,...f.componentes})))
 if(id){
   const dir="dados/campanhas/"+id
   mkdirSync(dir,{recursive:true})
   for(const [nome,rows] of [["ranking",top],["todos",fichas]] as const){
     writeFileSync(dir+"/"+nome+".csv",csv(rows))
     writeFileSync(dir+"/"+nome+".json",JSON.stringify(rows,null,2))
   }
   console.log(dir)
 }
}catch{console.error("Falha na execução. Confira banco, arquivos e histórico em /campanhas.");process.exitCode=1}
finally{await db.$disconnect()}

