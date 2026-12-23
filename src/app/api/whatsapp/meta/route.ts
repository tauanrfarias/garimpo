import { autenticado } from "@/lib/whatsapp/eventos";
import { registrarStatus } from "@/lib/whatsapp/historico";

import { integracao } from "@/lib/config";
import { receberMensagem } from "@/lib/conversa";


export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Verificação do webhook (a Meta chama com hub.challenge). */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const v = await integracao("whatsapp", "meta");
  if (u.get("hub.mode") === "subscribe" && v?.verifyToken && u.get("hub.verify_token") === String(v.verifyToken)) return new Response(u.get("hub.challenge") ?? "");
  return new Response("proibido", { status: 403 });
}

type Corpo = { entry?: { changes?: { value?: { metadata?: { phone_number_id?: string }; statuses?: { id:string; status:string; timestamp:string }[]; messages?: { id: string; from: string; timestamp: string; type: string; text?: { body?: string }; button?: { text?: string }; interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } }; audio?: { id: string; mime_type?: string } }[]; contacts?: { wa_id?: string; profile?: { name?: string } }[] } }[] }[] };

const GRAPH = "https://graph.facebook.com/v21.0";

export async function POST(req: Request) {
  const bruto = Buffer.from(await req.arrayBuffer());
  const v = await integracao("whatsapp", "meta");
  if (!v) return Response.json({ ok: false }, { status: 404 });
  if (!v.phoneNumberId || !autenticado(bruto,String(v.appSecret ?? ""),req.headers.get("x-hub-signature-256") ?? ""))
    return Response.json({ok:false},{status:401});
  let c: Corpo;
  try { c = JSON.parse(bruto.toString("utf8")); }
  catch { return Response.json({ok:false},{status:400}); }
  for (const e of c.entry ?? [])
    for (const ch of e.changes ?? []) {
      if (ch.value?.metadata?.phone_number_id !== String(v.phoneNumberId)) continue;
      for (const s of ch.value.statuses ?? [])
        await registrarStatus(s.id,s.status,s.timestamp);
      for (const m of ch.value?.messages ?? []) {
        if (!m.id || !/^\d{7,15}$/.test(m.from) || !/^\d{9,11}$/.test(m.timestamp)) continue;
        const texto = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? (m.audio ? "[áudio]" : `[${m.type}]`);
        const nome = ch.value?.contacts?.find((c) => c.wa_id === m.from)?.profile?.name ?? null;
        const auth = { authorization: `Bearer ${v.token}` };
        await receberMensagem({
          id: m.id,
          destino: m.from,
          telefone: m.from,
          deMim: false,
          texto,
          em: new Date(Number(m.timestamp) * 1000),
          nome,
          audio: m.audio
            ? {
                mime: m.audio.mime_type ?? "audio/ogg",
                buscar: async () => {
                  const info = (await (await fetch(`${GRAPH}/${m.audio!.id}`, { headers: auth, signal: AbortSignal.timeout(15_000) })).json()) as { url?: string };
                  if (!info.url) throw new Error("Meta: áudio sem URL");
                  const r = await fetch(info.url, { headers: auth, signal: AbortSignal.timeout(30_000) });
                  if (!r.ok) throw new Error(`Meta: áudio indisponível (${r.status})`);
                  return Buffer.from(await r.arrayBuffer());
                },
              }
            : null,
        });
        await registrarStatus(m.id,"received",m.timestamp);
      }
    }
  return Response.json({ ok: true });
}
