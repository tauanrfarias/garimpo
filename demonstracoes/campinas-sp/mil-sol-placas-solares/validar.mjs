import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
mkdirSync('.qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
for(const w of (process.argv.includes('--offline')?[391,1441,375]:[390,1440,320,375,430,768,1024,1920,391,1441])){
 const mobile=w<800, js=![391,1441].includes(w)
 const page=await browser.newPage({viewport:{width:w,height:mobile?844:940},hasTouch:mobile,isMobile:mobile,javaScriptEnabled:js,reducedMotion:w===390||w===1024?'reduce':'no-preference'})
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('https://**',r=>r.fulfill({status:204}))
 await page.goto(js&&!process.argv.includes('--offline')?'http://127.0.0.1:4321/':pathToFileURL('Mil-Sol.html').href)
 await page.evaluate(()=>document.fonts.ready)
 await page.keyboard.press('Tab')
 assert(await page.locator('.skip:focus').count())
 await page.keyboard.press('Shift+Tab')
 await page.locator('figure').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())))
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
 const data=await page.evaluate(()=>[document.documentElement.scrollWidth,document.querySelectorAll('main>section').length,document.querySelectorAll('h1').length,document.querySelectorAll('img:not([alt])').length])
 console.log(w,data,errors)
 assert.deepEqual(data,[w,8,1,0])
 assert.deepEqual(errors,[])
 if([390,1440,320,1920].includes(w)){
 const buf=await page.screenshot({fullPage:true,animations:'disabled'})
 await sharp(buf).resize(w>800?510:205).png().toFile('.qa/'+w+'.png')
 }
 if(w<=768 && js){
 await page.locator('.menu summary').tap()
 assert(await page.locator('.menu[open]').count())
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('.menu[open]').count(),0)
 }
 if(js){
 const fields=page.locator('input')
 for(const [i,n] of ['130,5','200','300'].entries())await fields.nth(i).fill(n)
 assert.match(decodeURIComponent(await page.locator('#calcular').getAttribute('href')),/210,17/)
 await fields.first().fill('-20')
 assert.equal(await page.locator('[aria-invalid=true]').count(),1)
 await page.locator('#cuidados summary').first().click()
 assert(await page.locator('#cuidados details[open]').count())
 }
 const q=page.locator('#duvidas summary').first()
 await q.focus()
 await q.press('Enter')
 assert(await page.locator('#duvidas details[open]').count())
 for(const [i,part] of ['wa.me/5519992064114','instagram.com/milsolplacasolares/','query_place_id=ChIJjXqILQ_fEKwR_cpnV5aOgYo'].entries()){
 const a=page.locator('footer a').nth(i)
 const href=await a.getAttribute('href')
 assert(href?.includes(part),JSON.stringify([i,href,part,page.url()]))
 await a.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
 if(!js){assert(await a.isVisible());await a.focus();assert(await a.evaluate(el=>document.activeElement===el));continue}
 await a.evaluate(el=>el.addEventListener('click',e=>{e.preventDefault();el.dataset.verified=el.href},{once:true}))
 await (mobile?a.tap():a.click())
 assert.equal(await a.getAttribute('data-verified'),href)
 }
 await page.close()
}
}finally{await browser.close()}
