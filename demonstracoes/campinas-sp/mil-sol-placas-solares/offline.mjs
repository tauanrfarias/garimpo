import fs from 'node:fs'
let h=fs.readFileSync('dist/index.html','utf8')
h=h.replace(/<script type="module" src="(.*?)"><\/script>/g,(_,src)=>'<script type="module">'+fs.readFileSync('dist'+src,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>')
h=h.replace(/ srcset="[^"]*"/g,'').replace(/\/(casa1880.webp|limpeza1024.webp|m.woff2)/g,(_,name)=>'data:'+(name.endsWith('webp')?'image/webp':'font/woff2')+';base64,'+fs.readFileSync('dist/'+name).toString('base64'))
fs.writeFileSync('Mil-Sol.html',h)
