import { classificarSite } from "./site";
import type { Lugar } from "./rastro";

export type Peso = "forte" | "medio" | "neutro";
export const temCelular=(tel:string|null)=>/^(?:55)?(?:\d{2})?9\d{8}$/.test((tel??"").replace(/\D/g,""));

export function scoreOportunidade(l:Lugar,peso:Peso="forte") {
  const tipo=classificarSite(l.site).tipo, estado=l.revisao?.estado;
  const social=tipo==="social" || tipo==="whatsapp";
  const site=peso==="neutro"?20:peso==="medio"?(social?30:tipo==="nenhum"?22:16):
    estado==="reformular"?28:tipo==="hospedada"?20:tipo==="proprio"?8:
    estado==="ausente"?(social?34:40):14;
  const nota=l.nota??0, avaliacoes=l.totalAvaliacoes??0;
  return Math.min(100,site+(temCelular(l.telefone)?25:l.telefone?8:0)+
    (nota>=4.5?20:nota>=4?12:nota>0?5:0)+(avaliacoes>=50?15:avaliacoes>=15?9:avaliacoes>0?4:0));
}

export function ehQuente(l:Lugar,peso:Peso="forte") {
  return scoreOportunidade(l,peso)>=78 && (peso!=="forte" ||
    (temCelular(l.telefone) && ["ausente","reformular"].includes(l.revisao?.estado??"")));
}
