// @ts-expect-error O painel não inclui os tipos do runtime Bun.
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { protegido, type Lead } from "../src/lib/comercial";
import { pasta } from "../src/lib/campanha-local";

const url = process.env.DATABASE_URL || readFileSync("dados/.banco","utf8").split("|")[1];
if (!url.startsWith("file:")) throw Error("Conferência local exige SQLite");
const db = new Database(url.slice(5),{readonly:true});
const conferir = db.transaction(() => {
  const eventos = db.query("SELECT tipo,texto FROM Evento WHERE negocioId=?");
  const cobrancas = db.query("SELECT id FROM Cobranca WHERE negocioId=? LIMIT 1");
  const linhas = db.query("SELECT id,nome,cidade,telefone,whatsapp,etapa,valorFechado,contatadoEm,observacoes FROM Negocio").all() as (Lead & {id:string})[];
  return linhas.map(n => ({
    nome:n.nome,cidade:n.cidade,telefone:n.telefone,whatsapp:n.whatsapp,
    bloqueado:protegido({...n,eventos:eventos.all(n.id) as Lead["eventos"],cobrancas:cobrancas.all(n.id)})
  }));
});
const registros = conferir();
db.close();
if(!existsSync(pasta)) mkdirSync(pasta,{recursive:true});
writeFileSync(pasta+"/conferencia.json",JSON.stringify({data:Date.now(),registros}));
console.log(registros.length,"negócios conferidos em modo somente leitura");
