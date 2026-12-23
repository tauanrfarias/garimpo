import { Projecoes, type Filtros } from "./projecoes";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Copiar, Enviar } from "@/components/cliente";
import { exigirUsuario } from "@/lib/sessao";
import { db } from "@/lib/db";
import { aprovarPrevia, publicarPrevia, renovarPrevia, tirarPreviaDoAr } from "@/lib/cloudflare-pages";
import Simulador from "./simulador";
import {Missao} from "./missao";

export const metadata = { title: "Central comercial", robots: { index: false, follow: false } };
const data = (d: Date | null) => d?.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) ?? "—";

async function alterar(id: string, form: FormData) {
  "use server";
  await exigirUsuario();
  try {
    switch (form.get("acao")) {
      case "aprovar": await aprovarPrevia(id); break;
      case "publicar": await publicarPrevia(id); break;
      case "retirar": await tirarPreviaDoAr(id); break;
      case "renovar": {
        const dias = Number(form.get("dias"));
        if (!Number.isInteger(dias) || dias < 1 || dias > 365) throw Error();
        await renovarPrevia(id, dias);
        break;
      }
      default: throw Error();
    }
  } catch {
    redirect("/comercial?falha=1");
  }
  revalidatePath("/comercial");
  redirect("/comercial?ok=1");
}

export default async function Comercial({ searchParams }: { searchParams: Promise<Filtros & { falha?: string; ok?: string }> }) {
  await exigirUsuario();
  const { falha, ok } = await searchParams;
  const previas = await db.previa.findMany({
    orderBy: { criadoEm: "desc" },
    include: { negocio: { select: { nome: true, etapa: true } }, deploys: { orderBy: { versao: "desc" } } },
  });
  return <div className="space-y-5">
    <header><h1 className="text-3xl tracking-tight">Central comercial</h1>
      <p className="text-sm text-tinta-2">Cloudflare Pages · Horários de Brasília</p></header>
    <Projecoes {...await searchParams}/>
    <Missao/>
    {falha ? <p role="alert">A operação falhou. Confira a aprovação, o prazo e as conexões antes de tentar novamente.</p>
      : ok && <p role="status">Operação concluída. Confira o estado da prévia abaixo.</p>}
    <Simulador />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl">Demonstrações ({previas.length})</h2>
      <a className="btn btn-linha btn-sm" href="/previas">Prévias e modelos</a>
    </div>
    {!previas.length && <p className="text-tinta-2">Nenhuma demonstração cadastrada. Gere a primeira na ficha do negócio.</p>}
    {previas.map(p => {
      const atual = p.deploys[0];
      const link = atual?.status === "VALIDADO" && !atual.simulado && atual.expiraEm > new Date() &&
        atual.validadoEm && atual.url && atual.url === p.linkPublico && p.publicadaEm &&
        p.status !== "DESCARTADA" && p.expiraEm > new Date() && /^https:\/\/[a-z0-9.-]+\.pages\.dev\/?$/i.test(atual.url) ? atual.url : null;
      return <section key={p.id} className="space-y-3 bg-superficie rounded-xl border border-linha p-4 text-sm wrap-anywhere">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">{p.negocio.nome}</h3>
          <strong>{atual?.status ?? "Sem publicação registrada"}</strong>
        </div>
        <p>{p.slug} · {p.negocio.etapa} · {p.status}</p>
        <p className="text-tinta-2">Publicação {data(p.publicadaEm)} · Expira em {data(p.expiraEm)} · {p.visitas} visitas · Última visita {data(p.vistaEm)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <a className="underline" href={"/p/" + encodeURIComponent(p.slug)} target="_blank" rel="noopener noreferrer">Revisar localmente</a>
          {link && <><a className="underline" href={link} target="_blank" rel="noopener noreferrer">{link}</a><Copiar texto={link} rotulo="Copiar link" /></>}
        </div>
        <form action={alterar.bind(null, p.id)} className="flex flex-wrap items-center gap-2">
          <Enviar name="acao" value="aprovar" className="btn btn-acao btn-sm">Aprovar qualidade</Enviar>
          <Enviar name="acao" value="publicar" className="btn btn-linha btn-sm">{atual ? "Republicar" : "Publicar"}</Enviar>
          <label>Dias <input name="dias" className="w-16 rounded border border-linha p-1" type="number" min="1" max="365" defaultValue="7" /></label>
          <Enviar name="acao" value="renovar" className="btn btn-linha btn-sm">Renovar</Enviar>
          <Enviar name="acao" value="retirar" className="btn btn-perigo btn-sm">Retirar do ar</Enviar>
        </form>
        {!!p.deploys.length && <details><summary className="cursor-pointer">Histórico de versões</summary>
          {p.deploys.map(d => <p key={d.versao}>v{d.versao} · {d.simulado ? "Simulação" : d.projeto} · {d.status} · {d.deploymentId ?? "—"} · Validação {data(d.validadoEm)}</p>)}
        </details>}
      </section>;
    })}
  </div>;
}
