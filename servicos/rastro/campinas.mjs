import fs from "node:fs";
import {randomUUID} from "node:crypto";
const dir="../../triagem-campinas";
fs.mkdirSync(dir,{recursive:true});
Object.assign(process.env,{RASTRO_PORT:"4371",RASTRO_TOKEN:randomUUID(),GOOGLE_MAPS_HEADLESS:"1"});
await import("./src/index.ts");
for(const [i,tipo] of ["marcenaria móveis planejados","esquadrias de alumínio","instalação de ar condicionado comercial","implante dentário","clínica de estética avançada","energia solar","arquitetura e design de interiores","construtora reformas de alto padrão","construção de piscinas","oficina especializada carros importados"].entries()){
 const file=dir+"/"+i+".json";
 if(fs.existsSync(file))continue;
 const r=await fetch("http://127.0.0.1:4371/vizinhos",{method:"POST",headers:{"content-type":"application/json","x-rastro-token":process.env.RASTRO_TOKEN},body:JSON.stringify({tipo,cidade:"Campinas, SP",limite:20,semSite:true})});
 const resp=await r.json();
 console.log(tipo,r.status,resp.lugares?.length,resp.motivo);
 if(!r.ok){console.log(resp);break}
 fs.writeFileSync(file,JSON.stringify({tipo,...resp},null,2));
}
process.kill(process.pid,"SIGINT")
