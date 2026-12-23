import { db } from "@/lib/db";
import { atualizar } from "./eventos";

export async function registrarStatus(id:string,estado:string,timestamp:string) {
  if (!id || id.length>512) return;
  const chave = "wa:event:"+id;
  for (let i=0;i<4;i++) {
    const atual = await db.config.upsert({where:{chave},create:{chave,valor:""},update:{}});
    const valor = atualizar(atual.valor,estado,timestamp);
    if (valor===atual.valor) return;
    const r = await db.config.updateMany({where:{chave,valor:atual.valor},data:{valor}});
    if (r.count) return;
  }
  throw Error("Conflito ao registrar confirmação da Meta");
}
