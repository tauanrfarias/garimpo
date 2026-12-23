import { exigirUsuario } from "@/lib/sessao";
import { db } from "@/lib/db";
import { responder } from "@/lib/comercial/sales";
import { revalidatePath } from "next/cache";

async function executar(form:FormData){
  "use server";
  const id="sim:"+ (await exigirUsuario()).id;
  const acao=form.get("acao");
  if(acao==="parar"){
    const chave="comercial:stop";
    await db.config.upsert({where:{chave},create:{chave,valor:"true"},update:{valor:"true"}});
  }else{
    const sessao=await db.sessaoComercial.upsert({where:{id},create:{id},update:{}});
    const revisao=Number(form.get("revisao"));
    if(sessao.revisao!==revisao) return;
    const pergunta=String(form.get("texto")??"").trim().slice(0,800);
    const historico=JSON.parse(sessao.historico);
    if(acao==="reiniciar"){
      await db.sessaoComercial.updateMany({where:{id,revisao},data:{memoria:"{}",historico:"[]",etapa:"CONTACTED",revisao:{increment:1}}});
    }else if(pergunta && !["HUMAN_SUPPORT","DO_NOT_CONTACT","LOST","PROPOSAL_ACCEPTED"].includes(sessao.etapa)){
      const r=responder(pergunta,historico.length?sessao.memoria:responder("Oi","{}","inicio","https://rg-campinas.invalid","RG Campinas").memoria,String(revisao),"https://rg-campinas.invalid","RG Campinas");
      historico.push({pergunta,resposta:r.texto,etapa:r.etapa});
      await db.sessaoComercial.updateMany({where:{id,revisao},data:{memoria:r.memoria,historico:JSON.stringify(historico),etapa:r.etapa,revisao:{increment:1}}});
    }
  }
  revalidatePath("/comercial");
}
export default async function Simulador(){
  const id="sim:"+(await exigirUsuario()).id;
  const s=await db.sessaoComercial.findUnique({where:{id}});
  const parado=(await db.config.findUnique({where:{chave:"comercial:stop"}}))?.valor==="true";
  return <form action={executar} className="rounded-2xl border border-black/10 p-5 space-y-3">
    <div className="flex justify-between flex-wrap"><strong>RG Campinas · Simulação · {s?.etapa??"CONTACTED"}</strong>
    <button className="text-red-700" name="acao" value="parar">{parado?"Envios pausados":"Interromper envios"}</button></div>
    <p>Opa! Sou o assistente virtual do Antonio Tauan. Preparei uma prévia para a RG Campinas. Posso te mostrar?</p>
    {JSON.parse(s?.historico??"[]").map((h:{pergunta:string;resposta:string;etapa:string},i:number)=><div key={i} className="break-words"><b>{h.pergunta}</b><p>{h.resposta}</p><small>{h.etapa}</small></div>)}
    <input type="hidden" name="revisao" value={s?.revisao??0}/>
    <div className="flex gap-3 flex-wrap"><input name="texto" className="border rounded-lg p-2 grow min-w-0" placeholder="Resposta fictícia do cliente" maxLength={800}/>
    <button className="bg-black text-white rounded-lg px-4 py-2">Simular</button><button name="acao" value="reiniciar">Reiniciar teste</button></div>
    <small>Sem envio externo. O link .invalid é fictício. Reiniciar apaga apenas esta conversa de teste.</small>
  </form>
}