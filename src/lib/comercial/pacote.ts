import { readdir, readFile, lstat } from "node:fs/promises";
import { join, extname } from "node:path";
import { createHash } from "node:crypto";

const mime:Record<string,string> = {html:"text/html",css:"text/css",js:"text/javascript",mjs:"text/javascript",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",avif:"image/avif",svg:"image/svg+xml",ico:"image/x-icon",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf"};
export type Arquivo = { caminho:string; tipo:string; conteudo:Buffer|string };

export async function estatico(raiz:string) {
  const arquivos:Arquivo[]=[];
  async function visitar(dir:string) {
    const pasta=join(raiz,dir);
    if((await lstat(pasta)).isSymbolicLink()) throw Error("Link simbólico");
    for(const item of await readdir(pasta,{withFileTypes:true})) {
      const caminho=dir+item.name;
      if(item.isSymbolicLink() || /^\.|dossi|proposta|config|secret|token|_worker|node_modules|briefing/i.test(item.name)) throw Error("Arquivo privado ou inválido");
      if(item.isDirectory()) { await visitar(caminho+"/"); continue; }
      if(caminho==="_headers") continue;
      const tipo=/-OFL\.txt$/.test(caminho)?"text/plain":mime[extname(caminho).slice(1).toLowerCase()];
      if(!tipo || !item.isFile()) throw Error("Formato fora da lista pública");
      arquivos.push({caminho,tipo,conteudo:await readFile(join(raiz,caminho))});
    }
  }
  await visitar("");
  return arquivos;
}

export function revisar(arquivos:Arquivo[]) {
  if(!arquivos.some(a=>a.caminho==="index.html")) throw Error("Falta index.html");
  const hash=createHash("sha256");
  for(const a of arquivos.sort((a,b)=>a.caminho.localeCompare(b.caminho))){
    const s=a.conteudo.toString();
    if(/BEGIN .*PRIVATE KEY|api[_-]?(token|key)\s*[:=]|Bearer [\w.-]{15,}|DATABASE_URL|dossiê interno/i.test(s)) throw Error("Conteúdo reservado");
    if(a.tipo==="text/html" && !/<body\b/i.test(s)) throw Error("HTML incompleto");
    hash.update(JSON.stringify([a.caminho,a.tipo,Buffer.byteLength(a.conteudo)])).update(a.conteudo);
  }
  return hash.digest("hex");
}