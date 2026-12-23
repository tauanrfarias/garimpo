import {exigirUsuario} from "@/lib/sessao"
import {estatico} from "@/lib/comercial/pacote"
import {readFile} from "node:fs/promises"
export async function GET(_:Request,{params}:{params:Promise<{slug:string,path:string[]}>}){
 await exigirUsuario()
 const {slug,path}=await params
 if(!["km","bianchi","fr","mil-sol","excellence"].includes(slug))return new Response(null,{status:404})
 const base="dados/missao02/"+slug
 const nome=path.join("/")
 const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer",
 "Content-Security-Policy":"sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms; default-src 'none'; style-src 'unsafe-inline' 'self'; script-src 'unsafe-inline' 'self'; img-src data: 'self'; font-src 'self' data:; frame-ancestors 'self'"}
 if(["desktop.png","mobile.png"].includes(nome))return new Response(new Uint8Array(await readFile(base+"/"+nome)),{headers:{...headers,"Content-Type":"image/png"}})
 const item=(await estatico(base+"/dist")).find(x=>x.caminho===nome)
 if(!item)return new Response(null,{status:404})
 return new Response(new Uint8Array(Buffer.from(item.conteudo)),{headers:{...headers,"Content-Type":item.tipo}})
}
