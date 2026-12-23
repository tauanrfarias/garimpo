export const servidorPadrao = "https://ovp.dresel.systems/api-sa/interpreter";
export const cobertura = "A cobertura de telefones varia. O OpenStreetMap não fornece notas do Google.";
export class FalhaOverpass extends Error {
  constructor(mensagem:string, readonly status=502) {super(mensagem)}
}
export async function overpass<T>(query:string, servidor?:string) {
  try {
    const r=await fetch(servidor?.trim() || servidorPadrao,{
      method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded","User-Agent":"Garimpo/1.0",Accept:"application/json"},
      body:new URLSearchParams({data:query}),cache:"no-store",signal:AbortSignal.timeout(30000)
    });
    if(r.status===429) throw new FalhaOverpass("Limite de consultas do Overpass atingido. Aguarde antes de repetir.",429);
    if(r.status===406) throw new FalhaOverpass("Overpass recusou a consulta (406). Confira o servidor e a região.");
    if(!r.ok) throw new FalhaOverpass("Falha no provedor Overpass (HTTP "+r.status+").");
    const dados=await r.json();
    if(dados?.remark || !Array.isArray(dados?.elements) || dados.elements.some((e:unknown)=>!e || typeof e!=="object" || !("id" in e)))
      throw new FalhaOverpass("Resposta incompleta do Overpass.");
    return dados as {elements:T[]};
  } catch(e) {
    if(e instanceof FalhaOverpass) throw e;
    if(e instanceof SyntaxError) throw new FalhaOverpass("JSON inválido do Overpass.");
    if(e instanceof Error && /Timeout|Abort/.test(e.name)) throw new FalhaOverpass("Tempo limite do Overpass excedido.",504);
    throw new FalhaOverpass("Falha na conexão com o Overpass.");
  }
}
export const testarOverpass=(servidor?:string)=>overpass("[out:json][timeout:5];node(-22.906,-47.062,-22.905,-47.061);out ids 1;",servidor);
