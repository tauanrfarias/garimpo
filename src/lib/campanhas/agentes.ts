import { z } from "zod"
import { contextoPesquisa, politicaInicial, prepararContexto, resultadoPesquisa } from "./contratos"
import type { ContextoPesquisa, ResultadoPesquisa } from "./contratos"
import type { Linha } from "./relatorio"
import type { Analise, Evidencia } from "./tipos-s2"
import type { RespostaIa } from "../ia/modelo"

const texto = z.string().trim().min(1).max(1500)
const lista = z.array(texto).max(10)
const consumo = z.strictObject({
  agente: z.enum(["ResearchAgent","CommercialIntelligenceAgent"]),
  tokens: z.int().nonnegative(), centavos: z.int().nonnegative()
})
const sugestao = z.strictObject({ oportunidades: lista.min(1), argumentos: lista.min(1), objecoes: lista.min(1), visual: texto })
export const contratoAnalise = sugestao.extend({
  diagnostico: texto, diferenciais: lista, briefing: texto, consumo: z.array(consumo).length(2)
})
const fontePublica = z.url({protocol:/^https?$/})
const dataPublica = z.union([z.iso.date(),z.iso.datetime({offset:true}).transform(valor=>valor.slice(0,10))])

/** A ferramenta só entrega registros da ficha que o orquestrador selecionou. */
export class ResearchAgent {
  async executar(contexto: ContextoPesquisa, consultar: (id:string)=>Promise<Evidencia[]>): Promise<ResultadoPesquisa> {
    const c = contextoPesquisa.parse(contexto)
    const registros = await consultar(c.achadoId)
    const evidencias = registros
      .filter(e=>e.status==="VALIDADO" && e.confianca>=80 && e.confianca<=100 && fontePublica.safeParse(e.url).success)
      .slice(0,10)
      .map(e=>({fonte:e.url,data:dataPublica.parse(e.data),fato:(e.campo+" — "+e.valor).slice(0,500)}))
    return resultadoPesquisa.parse({
      versao:c.versao, execucaoId:c.execucaoId, achadoId:c.achadoId, evidencias,
      hipoteses:[]
    })
  }
}

type Perfil = Pick<Linha,"nome"|"segmento"|"presenca"|"nota"|"totalAvaliacoes"|"whatsapp"|"website"|"faltas">
const diagnosticos: Record<Linha["presenca"],string> = {
  UNKNOWN:"Presença digital ainda sem validação suficiente.",
  SOCIAL_ONLY:"A pesquisa localizou redes sociais como canal web.",
  LINK_AGGREGATOR:"O canal revisado é um agregador de links.",
  NO_WEBSITE:"Ausência de site documentada na pesquisa.",
  BROKEN_WEBSITE:"Site indisponível na verificação registrada.",
  OUTDATED_WEBSITE:"Conteúdo desatualizado na verificação registrada.",
  LOW_CONVERSION_WEBSITE:"A revisão indica atrito no caminho até o contato.",
  GOOD_WEBSITE:"Site avaliado positivamente. Não priorizar substituição."
}

// O adaptador precisa reservar atomicamente o teto antes de chamar o modelo.
// Uma tentativa sem resposta válida mantém a reserva para conciliação posterior.
export interface ModeloOpcional {
  autorizado: boolean
  tokensPorExecucao: number
  centavosPorLead: number
  centavosPorCampanha: number
  reservar(execucaoId:string,achadoId:string,limites:{tokens:number;centavos:number;campanha:number}):Promise<boolean>
  sugerir(contexto:{segmento:string;presenca:string;beneficio:string},limite:number):Promise<Pick<RespostaIa,"texto"|"tokensEntrada"|"tokensSaida"|"cortada"> & {centavos:number}>
}
const limites = z.strictObject({tokens:z.int().positive(),centavos:z.int().positive(),campanha:z.int().positive()})

export class CommercialIntelligenceAgent {
  async executar(f:Perfil, pesquisa:ResultadoPesquisa, modelo?:ModeloOpcional):Promise<Analise>{
    const r = resultadoPesquisa.parse(pesquisa)
    const s = f.segmento
    const diagnostico = diagnosticos[f.presenca] + (f.website && f.presenca==="UNKNOWN"?" Verificar a qualidade do domínio localizado.":"")
    const diferenciais:string[] = []
    if(f.nota!=null && f.nota>=4.5)diferenciais.push("Nota pública de "+f.nota.toLocaleString("pt-BR",{minimumFractionDigits:1}))
    if(f.totalAvaliacoes!=null && f.totalAvaliacoes>=20)diferenciais.push(f.totalAvaliacoes+" avaliações na referência registrada")
    if(f.whatsapp)diferenciais.push("Canal comercial de WhatsApp identificado")
    const servico = r.evidencias.find(e=>e.fato.startsWith("servicos — "))
    if(servico)diferenciais.push(servico.fato.replace("servicos — ","Serviços documentados — "))
    const canal = f.whatsapp?"Preparar um pedido para o WhatsApp":"Validar o canal de atendimento preferido"
    let propostas:z.infer<typeof sugestao> = {
      oportunidades:[s.beneficio,canal],
      argumentos:["Hipótese a confirmar — "+s.dor,s.estrategia],
      objecoes:[f.presenca==="SOCIAL_ONLY"?"Já usamos as redes sociais.":f.website?"Já temos site.":"Já recebemos indicações.","Como justificar a manutenção mensal?"],
      visual:s.visual
    }
    const uso = {agente:"CommercialIntelligenceAgent" as const,tokens:0,centavos:0}
    const teto = modelo??politicaInicial
    const orcamento = limites.safeParse({tokens:teto.tokensPorExecucao,centavos:teto.centavosPorLead,campanha:teto.centavosPorCampanha})
    if(modelo?.autorizado===true && orcamento.success && orcamento.data.centavos<=orcamento.data.campanha){
      const l=orcamento.data
      try{
        if(await modelo.reservar(r.execucaoId,r.achadoId,l)){
          uso.centavos=l.centavos
          uso.tokens=l.tokens
          // Sem texto externo, contato, histórico, score ou acesso ao banco.
          const resposta=await modelo.sugerir({segmento:s.id,presenca:f.presenca,beneficio:s.beneficio},l.tokens)
          const medido=consumo.parse({...uso,tokens:resposta.tokensEntrada+resposta.tokensSaida,centavos:resposta.centavos})
          Object.assign(uso,medido)
          if(!resposta.cortada && uso.tokens<=l.tokens && uso.centavos<=l.centavos)
            propostas=sugestao.parse(JSON.parse(resposta.texto))
        }
      }catch{ /* A indisponibilidade do provedor não impede a análise local. */ }
    }
    return contratoAnalise.parse({
      diagnostico, diferenciais, ...propostas,
      briefing:[f.nome.slice(0,200),s.nome,diagnostico,s.beneficio,
        f.faltas.length?"Validar "+f.faltas.join(", "):"Reconfirmar escopo e permissão antes de abordar"].join(" · "),
      consumo:[{agente:"ResearchAgent",tokens:0,centavos:0},uso]
    })
  }
}

export async function analisar(execucaoId:string,ficha:Linha,evidencias:Evidencia[],modelo?:ModeloOpcional):Promise<Analise>{
  const contexto=prepararContexto(execucaoId,ficha)
  const pesquisa=await new ResearchAgent().executar(contexto, async id=>id===ficha.id?evidencias:[])
  const {nome,segmento,presenca,nota,totalAvaliacoes,whatsapp,website,faltas}=ficha
  return new CommercialIntelligenceAgent().executar(
    {nome,segmento,presenca,nota,totalAvaliacoes,whatsapp,website,faltas},pesquisa,modelo
  )
}
