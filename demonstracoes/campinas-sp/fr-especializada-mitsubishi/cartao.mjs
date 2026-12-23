import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try {
const p=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
await p.goto(new URL('./Previa-FR.html',import.meta.url).href)
await p.evaluate(async()=>{
const logo=document.querySelector('.logo')
const hero=document.querySelector('.hero')
const tag=hero.querySelector('.tag')
const title=hero.querySelector('h1')
const photo=hero.querySelector('img')
document.body.replaceChildren(photo,logo,tag,title)
const caption=document.createElement('span')
caption.textContent='Imagem ilustrativa'
caption.className='caption'
document.body.append(caption)
await photo.decode()
})
await p.addStyleTag({content:`
body{background:black;color:white;padding:64px 0 0 65px;isolation:isolate}
body>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:30% center;z-index:-2}
body:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,black,#000a 36%,transparent 56%);z-index:-1}
.logo{width:max-content;transform:scale(1.38);transform-origin:top left}
.tag{margin:95px 0 25px;font-size:17px}
h1{font-size:80px;line-height:.99;margin:0}
.caption{position:absolute;right:28px;bottom:22px;font-size:15px;background:#000b;padding:4px 10px}
`})
await p.evaluate(()=>document.fonts.ready)
mkdirSync('public',{recursive:true})
await p.screenshot({path:'public/oficina.jpg',quality:90})
} finally {await browser.close()}
