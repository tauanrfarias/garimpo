import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "../../generated/prisma/client";
import type { Ficha } from "./motor";
import type { Linha, Resumo } from "./relatorio";

export function repositorio(db: PrismaClient) {
  return {
    iniciar(id: string, cidade: string, parametros: string) {
      return db.execucao.create({
        data: {
          campanha: { connectOrCreate: { where: { id }, create: { id, cidade } } },
          status: "EM CURSO",
          parametros,
        },
        select: { id: true },
      });
    },
    falhar(id: string) {
      return db.execucao.updateMany({
        where: { id, status: "EM CURSO" },
        data: { fim: new Date(), status: "FALHOU", erro: "Revise a pasta de entrada, os termos e a conexão local." },
      });
    },
    transacao<T>(fn: (repos: ReturnType<typeof operacoes>) => Promise<T>) {
      return db.$transaction(tx => fn(operacoes(tx)), { timeout: 60000, isolationLevel: "Serializable" });
    },
  };
}

function operacoes(tx: Prisma.TransactionClient) {
  return {
    async anteriores(campanhaId:string){
      const base=await tx.execucao.findFirst({where:{campanhaId,status:"CONCLUÍDA"},orderBy:{inicio:"desc"},
       select:{resultados:{select:{ficha:true}}}})
      return new Map(base?.resultados.map(r=>{
        const f=JSON.parse(r.ficha) as Linha
        return [f.placeId,f] as const
      }))
    },
    async vincular(filaId:string,campanhaId:string,parametros:string){
      const job=await tx.execucao.create({data:{campanhaId,status:"EM CURSO",parametros},select:{id:true}})
      const r=await tx.filaPesquisa.updateMany({where:{id:filaId,status:"PRONTA",execucaoId:null},
        data:{status:"CONCLUIDA",execucaoId:job.id,reserva:null,fim:new Date()}})
      if(!r.count)throw Error("Fila já finalizada")
      return job
    },
    contatos() {
      return tx.negocio.findMany({ select: { placeId: true, whatsapp: true, telefone: true } });
    },
    async concluir(id: string, ordem: Ficha[], dados: Resumo, coleta: Date) {
      const fichas: Linha[] = [];
      // Lotes pequenos para respeitar o limite de parâmetros do SQLite.
      for (let i = 0; i < ordem.length; i += 40) {
        const lote = ordem.slice(i, i + 40);
        const lugares = lote.map(f => {
          if (!f.placeId) throw new Error("Importação do Rastro sem identificador de lugar");
          return f.placeId;
        });
        // Um achado antigo pode ter recebido placeId depois de uma busca por telefone.
        const existentes = await tx.achado.findMany({
          where: { OR: [{ placeId: { in: lugares } }, { chave: { in: lugares.map(p => "p:" + p) } }] },
          select: { id: true, chave: true, placeId: true },
          orderBy: [{ primeiraVez: "asc" }, { id: "asc" }],
        });
        const novos: Prisma.AchadoCreateManyInput[] = [];
        lote.forEach((f, j) => {
          const placeId = lugares[j];
          const chave = "p:" + placeId;
          const anterior = existentes.find(a => a.chave === chave) ?? existentes.find(a => a.placeId === placeId);
          if (anterior?.placeId && anterior.placeId !== placeId) throw new Error("Chave de achado conflitante");
          const achadoId = anterior?.id ?? randomUUID();
          if (!anterior) {
            novos.push({
              id: achadoId, chave, placeId, nome: f.nome, telefone: f.telefone, cidade: f.cidade,
              categoria: f.categoria, endereco: f.endereco, site: f.site, nota: f.nota,
              avaliacoes: f.totalAvaliacoes, linkMaps: f.linkMaps, latitude: f.latitude,
              longitude: f.longitude, fontes: f.fonteVolume ? "rastro,diretorio" : "rastro",
              primeiraVez: coleta, ultimaVez: coleta,
            });
          }
          fichas.push({ ...f, id: achadoId });
        });
        if (novos.length) await tx.achado.createMany({ data: novos });
        await tx.qualificacao.createMany({
          data: fichas.slice(i).map((f, j) => ({
            execucaoId: id, achadoId: f.id, segmento: f.segmento.id, pontos: f.score,
            decisao: f.decisao, posicao: i + j + 1, ficha: JSON.stringify(f),
          })),
        });
      }
      await tx.execucao.update({
        where: { id, status: "EM CURSO" },
        data: { fim: new Date(), status: dados.alertas.length ? "PARCIAL" : "CONCLUÍDA", resumo: JSON.stringify(dados) },
      });
      return fichas;
    },
  };
}
