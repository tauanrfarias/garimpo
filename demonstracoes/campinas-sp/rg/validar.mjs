import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {resolve,extname} from 'node:path'

const maps='https://www.google.com/maps/search/?api=1&query=RG%20ar%20condicionado%20e%20eletricidade%20em%20geral&query_place_id=ChIJrXCBHAzJyJQRNj8KganeV-s'
const origin = 'https://rg-campinas.invalid/'
for (const sim of [false,true]) {
  execFileSync(process.execPath,['node_modules/astro/bin/astro.mjs','build'],{
    env:{...process.env,RG_SIM:sim?'1':'0',ASTRO_TELEMETRY_DISABLED:'1'},stdio:'inherit'
  })
  const read = file=>readFileSync((sim?'.simulacao/':'dist/')+file,'utf8')
  const html=read('index.html')
  assert.match(html,/lang="pt-BR"/)
  assert.match(html,/<title>[^<]+Campinas/)
  assert.match(html,/name="description" content="Instalação/)
  assert.equal(html.match(/<h1/g)?.length,1)
  assert.equal(html.match(/<img [^>]*alt="[^"]+"/g)?.length,2)
  const company=JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1])
  assert.equal(company.telephone,'+5519981537906')
  assert.equal(company.address.addressLocality,'Campinas')
  assert.equal(company.url,sim?origin:undefined)
  assert.equal(html.includes('noindex'),!sim)
  assert.equal(html.includes('rel="canonical" href="'+origin+'"'),sim)
  assert.equal(read('sitemap.xml').includes('<loc>'+origin+'</loc>'),sim)
  assert.equal(read('robots.txt'),sim?'User-agent: *\nAllow: /\nSitemap: '+origin+'sitemap.xml\n':'User-agent: *\nDisallow: /\n')
  assert.doesNotMatch(html,/Felíciano|13060-223|localhost|example\.com|mailto:/i)
  const links=[...html.matchAll(/href="(https?:[^"]+|tel:[^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'))
  assert(links.every(url=>[maps,origin,'tel:+5519981537906','https://www.instagram.com/rg_eletricidadeearcondicionado/'].includes(url)||url.startsWith('https://wa.me/5519982836813?text=')))
  assert.equal(new Set(links.filter(l=>l.includes('wa.me'))).size,7)
}
const server=createServer((req,res)=>{
  const path=req.url==='/'?'/index.html':req.url
  if(!/^\/(index.html|_astro\/[\w.-]+)$/.test(path)||!existsSync('dist'+path)) return res.writeHead(404).end()
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp'})[extname(path)]||'application/octet-stream')
  res.end(readFileSync(resolve('dist'+path)))
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
let browser
try {
  browser=await chromium.launch({channel:'chrome'})
  for(const [width,js,reduce] of [[320,false,true],[320,true,false],[375,true,false],[390,true,true],[430,true,false],[768,true,false],[1024,true,false],[1440,true,false],[1920,true,false]]){
    const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<=768,javaScriptEnabled:js,reducedMotion:reduce?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto('http://127.0.0.1:'+server.address().port)
    await page.evaluate(()=>document.fonts.ready)
    assert(await page.locator('h1').isVisible())
    assert(await page.locator('.intro .cta').isVisible())
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('img').naturalWidth>0),String(width))
    assert.equal(await page.locator('main > section').count(),8)
    for(const url of [maps,'https://wa.me/5519982836813?text=','https://www.instagram.com/rg_eletricidadeearcondicionado/']){
      const a=page.locator('footer a[href^="'+url+'"]').first()
      assert(await a.isVisible(),url)
      await a.click({trial:true,timeout:4000})
    }
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    if(js){
      if(width<=768){await page.locator('.menu').tap();await page.locator('nav a').first().waitFor({state:'visible'});await page.keyboard.press('Escape')}
      await page.locator('.planta button').last().click()
      await page.locator('.partes details[open]').last().waitFor()
      assert(await page.locator('.partes details').last().getAttribute('open')!==null)
      await page.locator('input').first().check()
      assert(decodeURIComponent(await page.locator('#pedido a').getAttribute('href')).includes('cidade e bairro'))
      await page.locator('input').first().uncheck()
    }
    const q=page.locator('#duvidas summary').first()
    if(width<768) await q.tap()
    else await q.press('Enter')
    await page.locator('#duvidas details p').first().waitFor({state:'visible',timeout:3000})
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    await page.evaluate(()=>Promise.all(Array.from(document.images,img=>{img.loading='eager';return img.decode()})))
    await page.waitForTimeout(850)
    if(js)await page.screenshot({path:'.astro/'+width+'full.jpg',fullPage:true})
    console.log(await page.evaluate(()=>performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)))
    assert.deepEqual(errors,[])
    console.log('OK',width,{js,reduce})
    await page.close()
  }
} finally {await browser?.close();server.close()}




