import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs"
import {createHash} from "node:crypto"
import {briefing,clientes,preparar,renderizar} from "../src/lib/comercial/producao"
import {revisar} from "../src/lib/comercial/pacote"
import type {Linha} from "../src/lib/campanhas/relatorio"

const args=process.argv.slice(2), replay=args.includes("--reproduzir")
const slugs=args.filter(x=>x!=="--reproduzir")
if(slugs.some(x=>!Object.hasOwn(clientes,x))) throw Error("Slug inválido")
const ler=(p:string)=>readFileSync(p,"utf8")
const salvar=(p:string,obj:unknown)=>writeFileSync(p,JSON.stringify(obj,null,2)+"\n")
const base:Linha[]=replay?[]:JSON.parse(ler("dados/campanhas/cmxxf7ge900018of6xwy1zn83/todos.json"))
for(const slug of Object.keys(clientes) as (keyof typeof clientes)[]){
 if(slugs.length&&!slugs.includes(slug))continue
 const dir="dados/missao02/"+slug,arquivo=dir+"/briefing.json",saida=dir+"/dist/index.html",log=dir+"/metricas.json"
 mkdirSync(dir+"/dist",{recursive:true})
 const inicio=performance.now()
 const b=replay?briefing.parse(JSON.parse(ler(arquivo))):preparar(slug,base.find(l=>l.id===clientes[slug])!)
 if(b.id!==clientes[slug]||b.design!==slug)throw Error("Briefing incompatível")
 const hashEntrada=createHash("sha256").update(JSON.stringify(b)).update(ler("src/lib/modelos.ts")).update(ler("src/lib/comercial/producao.ts"))
 if(slug==="fr")for(const p of ["src/lib/comercial/bento-oficina.ts","src/lib/modelos-prontos.ts","public/modelos/bento/bricolage.woff2","public/modelos/bento/inter-tight.woff2",...[4315572,8985519,8985860,8986040].map(id=>dir+"/"+id+".webp")])hashEntrada.update(readFileSync(p))
 const chave=hashEntrada.digest("hex")
 const hash=(conteudo:string)=>revisar([{caminho:"index.html",tipo:"text/html",conteudo}])
 const anterior=existsSync(log)?JSON.parse(ler(log)):null
 const cache=!replay&&anterior?.chave===chave&&existsSync(saida)&&hash(ler(saida))===anterior.hash
 if(!replay)salvar(arquivo,b)
 const html=cache?ler(saida):renderizar(b)
 const digest=hash(html)
 if(!cache)writeFileSync(saida,html)
 const ms=performance.now()-inicio
 const dados={chave,hash:digest,bytes:Buffer.byteLength(html),chamadasIA:0,cache,ms,frioMs:cache?anterior.frioMs:ms,quenteMs:cache?ms:null}
 if(!replay)salvar(log,dados)
 console.log(slug,dados)
}
