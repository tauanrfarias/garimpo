import { Copiar } from "./cliente";
import { linkDemo } from "@/lib/demonstracao";

export function Demo({texto}:{texto?:string}) {
  const d=texto && linkDemo(texto);
  if(!d) return null;
  return <div className="flex flex-wrap items-center gap-2 text-sm">
    <a className="link" href={d.url} target="_blank" rel="noreferrer">Abrir demonstração ↗</a>
    {d.local?<strong>Local · não envie ao cliente</strong>:<Copiar texto={d.url} rotulo="Copiar link"/>}
  </div>;
}
