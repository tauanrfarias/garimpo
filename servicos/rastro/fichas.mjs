import {chromium} from 'playwright'
import fs from 'node:fs'
const b=await chromium.launch(), p=await b.newPage({locale:'pt-BR'})
const base='../../triagem-campinas/'
const seen=fs.existsSync(base+'fichas.json')?JSON.parse(fs.readFileSync(base+'fichas.json')):{}
for(let i=0;i<10;i++){
 const file=base+i+'.json'
 if(!fs.existsSync(file))continue
 const places=JSON.parse(fs.readFileSync(file)).lugares.filter(l=>l.nota>=4.5&&l.telefone?.includes(') 9')&&l.endereco?.includes('Campinas - SP')&&!seen[l.placeId])
 for(const l of places.slice(0,Number(process.argv[2]||1))){
 await p.goto(l.linkMaps,{waitUntil:'domcontentloaded'})
 await p.waitForTimeout(3200)
 const body=(await p.locator('body').innerText()).slice(0,1200)
 console.log(body.slice(0,250))
 if(!body.match(/avaliaç|comentário|estrel|\(\d+\)/i)){console.log(body);await b.close();process.exit(0)}
 seen[l.placeId]={nome:l.nome,body,url:p.url()}
 fs.writeFileSync(base+'fichas.json',JSON.stringify(seen,null,2))
 }
}
await b.close()
