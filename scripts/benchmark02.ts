import {readFileSync,writeFileSync} from "node:fs"
import assert from "node:assert/strict"
import {briefing,clientes,renderizar} from "../src/lib/comercial/producao"
import {revisar} from "../src/lib/comercial/pacote"
const linhas=Object.keys(clientes).map(slug=>{
 const dir="dados/missao02/"+slug+"/"
 const json=readFileSync(dir+"briefing.json","utf8")
 const html=readFileSync(dir+"dist/index.html","utf8")
 const digest=(conteudo:string)=>revisar([{caminho:"index.html",tipo:"text/html",conteudo}])
 const hash=digest(html)
 const tempo=(cache:boolean)=>{
  const inicio=performance.now()
  const b=briefing.parse(JSON.parse(json))
  assert.equal(digest(cache?html:renderizar(b)),hash)
  return performance.now()-inicio
 }
 const amostras=[[],[]] as number[][]
 for(let i=0;i<110;i++)for(const j of [i%2,1-i%2]){
  const ms=tempo(Boolean(j))
  if(i>=10)amostras[j].push(ms)
 }
 const [renderMs,validarCacheMs]=amostras.map(a=>Number(a.sort((x,y)=>x-y)[50].toFixed(3)))
 return {slug,renderMs,validarCacheMs,repeticoes:100}
})
console.table(linhas)
writeFileSync("dados/missao02/benchmark.json",JSON.stringify(linhas,null,2))
