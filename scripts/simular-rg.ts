import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {responder} from "../src/lib/comercial/sales";

if(process.env.DATABASE_URL!=="file:./dados/sprint-local.db") throw Error("Use o banco isolado da sprint");
process.env.GARIMPO_MODO="SIMULATION";
const {db}=await import("../src/lib/db");
const pages=await import("../src/lib/cloudflare-pages");
const id=randomUUID();
process.env.GARIMPO_ESTATICO_ID=id;
process.env.GARIMPO_DIST_SITE="previas/rg-campinas";
const p=await db.previa.create({data:{
 id,slug:id,expiraEm:new Date(Date.now()+86400000),
 negocio:{create:{nome:"RG Campinas • SIMULAÇÃO"}},
 modelo:{create:{nome:"RG teste",slug:id,html:"<body>RG</body>"}}
}});
await assert.rejects(pages.publicarPrevia(id));
await pages.aprovarPrevia(id);
const {link}=await pages.publicarPrevia(id);
assert(link.endsWith(".invalid"));
assert.equal((await db.previa.findUniqueOrThrow({where:{id}})).linkPublico,null);
let memoria="{}";
for(const pergunta of ["Oi","Sim","Quanto custa?","Não quero mensalidade","Consigo desconto?","Quero falar com Antonio"]){
 const r=responder(pergunta,memoria,randomUUID(),link,"RG Campinas");
 memoria=r.memoria;
 if(pergunta==="Sim") assert(r.texto.includes(link));
 console.log(pergunta,r.etapa,r.texto);
}
const aceite=responder("Aceito",memoria,randomUUID(),link,"RG Campinas");
assert.equal(aceite.etapa,"PROPOSAL_ACCEPTED");
console.log("Após retomada humana fictícia",aceite.etapa);
await pages.renovarPrevia(id,1);
await pages.tirarPreviaDoAr(id);
assert.equal(await db.deployPrevia.count({where:{previaId:p.id,status:"RETIRADO"}}),1);
await db.$disconnect();