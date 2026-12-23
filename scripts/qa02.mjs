import {chromium} from "../servicos/rastro/node_modules/playwright/index.mjs"
import {mkdirSync,writeFileSync} from "node:fs"
import {resolve} from "node:path"
import {dirname,join} from "node:path"
import {createHash} from "node:crypto"
import {readFileSync} from "node:fs"
const b=await chromium.launch({channel:"chrome"})
try{
for(const slug of process.argv.length>2?process.argv.slice(2):["rg","km","fr","bianchi","mil-sol","excellence"]){
 const base="dados/missao02/"+slug
 mkdirSync(base,{recursive:true})
 const rg=slug==="rg"
 const path=resolve(rg?"previas/rg-campinas":base+"/dist","index.html")
 const html=readFileSync(path)
 const hash=createHash("sha256").update(JSON.stringify(["index.html","text/html",html.length])).update(html).digest("hex")
 const t=performance.now(),erros=[],medidas=[]
 for(const width of [1440,768,390,320]){
 const p=await b.newPage({viewport:{width,height:width>800?950:844},offline:true,hasTouch:width<=390,reducedMotion:width<=390?"reduce":"no-preference"})
 p.on("pageerror",e=>erros.push(e.message))
 p.on("requestfailed",r=>erros.push(r.url()))
 await p.route("**/*",r=>{
 const u=new URL(r.request().url())
 return u.host==="local.invalid"?r.fulfill({path:join(dirname(path),u.pathname)}):r.abort()
 })
 await p.goto("https://local.invalid/index.html")
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 if(rg){
 await p.fill("#bairro","Jardim Miranda")
 await p.locator("#bairro").blur()
 if(!await p.locator("#bairro").evaluate(e=>e.checkValidity()))erros.push("bairro")
 }
 const v=await p.evaluate(()=>{
 const falhas=[]
 if(document.documentElement.scrollWidth>innerWidth)falhas.push("overflow")
 if(!document.title||!document.querySelector("meta[name=description]")||document.querySelectorAll("h1").length!==1)falhas.push("metadados")
 if(!document.querySelector("svg,img"))falhas.push("imagem")
 for(const a of document.links){
 const href=a.getAttribute("href")
 if(!href||!(href.startsWith("#")?document.getElementById(href.slice(1)):/^(https:|tel:|mailto:)/.test(href)))falhas.push(href)
 }
 return {falhas,links:[...document.links].map(a=>a.href),ms:performance.getEntriesByType("navigation")[0].loadEventEnd}
 })
 const canal={km:"5519983245360",fr:"5519992446390",bianchi:"5519992889667","mil-sol":"5519992064114",excellence:"551933953777",rg:"5519981537906"}[slug]
 if(!v.links.some(a=>a.includes(canal)&& (["excellence","fr"].includes(slug)?a.startsWith("tel:"):/wa.me|whatsapp/.test(a))))erros.push("CTA")
 erros.push(...v.falhas)
 if(width===1440||width===390)await p.screenshot({path:base+(width===1440?"/desktop.png":"/mobile.png"),fullPage:true,animations:"disabled"})
 await p.addScriptTag({path:"dados/qa02/node_modules/axe-core/axe.min.js"})
 const violacoes=await p.evaluate(async()=> (await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}})).violations.map(x=>[x.id,x.nodes.map(n=>n.target)]))
 if(violacoes.length)erros.push(...violacoes)
 const contrastes=[]
 if(!rg){
 const medir=async()=>p.evaluate(()=>{
 const lum=c=>c.match(/\d+/g).slice(0,3).reduce((n,x,i)=>{
 const v=Number(x)/255
 return n+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 },.05)
 return Math.min(...[...document.querySelectorAll("strong,a,h1,h2,h3,em,p,small,aside,footer div")].filter(e=>e.offsetWidth).map(e=>{
 let parent=e
 while(getComputedStyle(parent).backgroundColor==="rgba(0, 0, 0, 0)")parent=parent.parentElement
 const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(parent).backgroundColor)
 return Math.max(a,b)/Math.min(a,b)
 }))
 })
 contrastes.push(await medir())
 const cta=p.locator(".hero .btn,.bt-hero .pv-botao")
 await cta.hover()
 contrastes.push(await medir())
 await p.mouse.move(0,0)
 await p.keyboard.press("Tab")
 await cta.focus()
 contrastes.push(await medir())
 if(Math.min(...contrastes)<4.5)erros.push("Contraste abaixo de 4,5")
 const contato=p.locator("nav a").last()
 if(width<=390)await contato.tap()
 else await contato.click()
 if(!p.url().endsWith("#contato"))erros.push("navegação")
 }
 medidas.push({width,ms:v.ms,links:v.links.length,contrastes})
 await p.close()
 }
 const resultado={hash,ok:!erros.length,ms:Math.round(performance.now()-t),bytes:html.length,medidas,erros}
 writeFileSync(base+"/qa.json",JSON.stringify(resultado,null,2))
 console.log(slug,resultado.ok,resultado.ms,JSON.stringify(erros).slice(0,350))
 if(!resultado.ok)process.exitCode=1
}
}finally{await b.close()}
