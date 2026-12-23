import { chromium } from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch()
const page=await browser.newPage({locale:'pt-BR'})
const pause=ms=>new Promise(ok=>setTimeout(ok,ms))
for(let i=0;i<10;i++){
 const base='../../triagem-campinas/'+i;
 if(fs.existsSync(base+'.cards.json'))continue
 for(let j=0;j<50&&!fs.existsSync(base+'.json');j++)await pause(4000)
 if(!fs.existsSync(base+'.json'))break
 const {tipo}=JSON.parse(fs.readFileSync(base+'.json'))
 await page.goto('https://www.google.com/maps/search/'+encodeURIComponent(tipo+' em Campinas, SP')+'?hl=pt-BR',{waitUntil:'domcontentloaded'})
 const feed=page.locator('[role=feed]').first()
 await feed.waitFor({timeout:20000})
 const bag=new Map()
 for(let j=0;j<10;j++){
  const rows=await feed.locator('[role=article]').evaluateAll(els=>els.map(el=>({nome:el.getAttribute('aria-label'),link:el.querySelector('a')?.href,nota:[...el.querySelectorAll('[aria-label]')].map(x=>x.getAttribute('aria-label')).find(x=>/avaliaç|estrel/i.test(x)),text:el.innerText.slice(0,150)})))
  rows.forEach(r=>bag.set(r.nome,r))
  if(j===0)console.log(rows[0])
  if(bag.size>=80)break
  await feed.evaluate(e=>e.scrollTop=e.scrollHeight)
  await pause(1500)
 }
 console.log(tipo,bag.size)
 fs.writeFileSync(base+'.cards.json',JSON.stringify([...bag.values()],null,2))
 await pause(6500)
}
await browser.close()
