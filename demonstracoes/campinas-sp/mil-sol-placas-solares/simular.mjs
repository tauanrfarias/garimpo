import fs from 'node:fs'
import assert from 'node:assert/strict'
const url='https://mil-sol.invalid/', dir='simulacao/'
fs.cpSync('dist',dir,{recursive:true})
let html=fs.readFileSync(dir+'index.html','utf8').replace('noindex,nofollow','index,follow').replace('</head>',`<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"></head>`)
assert(html.includes('index,follow')&&!/noindex|localhost|127\.0\.0\.1|example\.com/.test(html))
assert([...html.matchAll(/wa\.me\/(\d+)/g)].every(m=>m[1]==='5519992064114'))
assert(html.includes('tel:+5519992064114')&&html.includes('milsolplacasolares')&&html.includes('ChIJjXqILQ_fEKwR_cpnV5aOgYo'))
fs.writeFileSync(dir+'index.html',html)
fs.writeFileSync(dir+'robots.txt','User-agent: *\nAllow: /\nSitemap: '+url+'sitemap.xml')
fs.writeFileSync(dir+'sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+url+'</loc></url></urlset>')
for(const f of ['robots.txt','sitemap.xml','index.html'])assert(fs.readFileSync(dir+f,'utf8').includes(url))
