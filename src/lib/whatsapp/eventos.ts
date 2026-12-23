import { createHmac, timingSafeEqual } from "node:crypto";

export function autenticado(body: Buffer, secret: string, assinatura: string) {
  if (!secret.trim() || !/^sha256=[a-f0-9]{64}$/.test(assinatura)) return false;
  const digest = createHmac("sha256",secret).update(body).digest();
  return timingSafeEqual(digest,Buffer.from(assinatura.slice(7),"hex"));
}

const estados = ["received","sent","failed","delivered","read"];
type Registro = { estado:string; datas:Record<string,string> };
export function atualizar(valor:string, estado:string, timestamp:string) {
  if (!estados.includes(estado) || !/^\d{9,11}$/.test(timestamp)) return valor;
  const r:Registro = valor ? JSON.parse(valor) : {estado,datas:{}};
  if (r.datas[estado]) return valor;
  r.datas[estado] = new Date(Number(timestamp)*1000).toISOString();
  if (estados.indexOf(estado)>estados.indexOf(r.estado)) r.estado=estado;
  return JSON.stringify(r);
}
