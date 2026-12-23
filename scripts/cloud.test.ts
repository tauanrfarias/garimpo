import {test} from "node:test";
import assert from "node:assert/strict";
import {estatico,revisar} from "../src/lib/comercial/pacote";
test("RG Campinas • distribuição Astro sem cabeçalhos privados",async()=>{
 const arquivos=await estatico("previas/rg-campinas");
 assert(arquivos.some(a=>a.tipo==="font/woff2"));
 assert.equal(arquivos.filter(a=>a.tipo==="image/webp").length,2);
 assert(!arquivos.some(a=>a.caminho==="_headers"));
 const hash=revisar(arquivos);
 assert.throws(()=>revisar([...arquivos,{caminho:"app.js",tipo:"text/javascript",conteudo:"DATABASE_URL"}]));
 assert.notEqual(hash,revisar(arquivos.map(a=>({...a,conteudo:a.conteudo+" "}))));
});