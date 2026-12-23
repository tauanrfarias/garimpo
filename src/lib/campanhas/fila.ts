import { randomUUID } from "node:crypto"
import type { Prisma, PrismaClient } from "../../generated/prisma/client"
import { campanha } from "./config"

const max = Number(process.env.GARIMPO_TENTATIVAS)
const tentativasMaximas = Number.isInteger(max)&&max>=1&&max<=5?max:2
export async function cancelarFila(db:PrismaClient,id:string){
  return db.$transaction(async tx=>{
    const alterada=await tx.filaPesquisa.updateMany({where:{id,reserva:campanha.id,status:{in:["ATIVA","PAUSADA"]}},
      data:{reserva:null,status:"CANCELADA",fim:new Date()}})
    if(alterada.count)await tx.itemPesquisa.updateMany({where:{filaId:id,status:{in:abertas}},
      data:{status:"CANCELADO",token:null,validade:null,fim:new Date()}})
    return alterada.count
  })
}
const prazoMs = 60_000
const abertas = ["PENDENTE", "EM_CURSO"]

export async function iniciarFila(db: PrismaClient, baseId: string, ids: string[]): Promise<string> {
  const unicos = [...new Set(ids)]
  if (!unicos.length) throw new Error("Selecione pelo menos uma empresa.")
  const reserva = campanha.id
  const existente = await db.filaPesquisa.findUnique({ where: { reserva }, select: { id: true } })
  if (existente) return existente.id
  const total = await db.qualificacao.count({
    where: { execucaoId: baseId, execucao: { campanhaId: reserva }, achadoId: { in: unicos } }
  })
  if (total !== unicos.length) throw new Error("Empresa fora da execução de origem.")
  try {
    return await db.$transaction(async tx => {
      const fila = await tx.filaPesquisa.create({ data: { baseId, reserva } })
      for (let i = 0; i < unicos.length; i += 100) {
        await tx.itemPesquisa.createMany({
          data: unicos.slice(i, i + 100).map((achadoId, j) => ({ filaId: fila.id, achadoId, ordem: i + j }))
        })
      }
      return fila.id
    }, { timeout: 20_000 })
  } catch (erro) {
    // Duas requisições podem ter validado a mesma campanha antes do primeiro INSERT.
    const concorrente = await db.filaPesquisa.findUnique({ where: { reserva }, select: { id: true } })
    if (concorrente) return concorrente.id
    throw erro
  }
}

export async function pausar(db: PrismaClient, id: string) {
  await db.filaPesquisa.updateMany({
    where: { id, status: "ATIVA", reserva: campanha.id }, data: { status: "PAUSADA" }
  })
}

export async function retomar(db: PrismaClient, id: string) {
  await db.filaPesquisa.updateMany({
    where: { id, status: "PAUSADA", reserva: campanha.id }, data: { status: "ATIVA" }
  })
}

async function verificarFim(tx: Prisma.TransactionClient, id: string) {
  await tx.filaPesquisa.updateMany({
    where: {
      id, reserva: campanha.id, status: { in: ["ATIVA", "PAUSADA"] },
      itens: { none: { status: { in: abertas } } }
    },
    data: { status: "PRONTA" }
  })
}

export async function proxima(db: PrismaClient, id: string): Promise<{ achadoId: string; token: string } | null> {
  return db.$transaction(async tx => {
    // Primeiro write trava a fila até o commit. O processamento ocorre fora da transação.
    const trava = await tx.filaPesquisa.updateMany({
      where: { id, reserva: campanha.id, status: "ATIVA" }, data: { status: "ATIVA" }
    })
    if (!trava.count) return null
    const inicio = new Date()
    const expirado = { filaId: id, status: "EM_CURSO", validade: { lte: inicio } }
    await tx.itemPesquisa.updateMany({
      where: { ...expirado, tentativas: { gte: tentativasMaximas } },
      data: { status: "ERRO", token: null, validade: null, fim: inicio, erro: "Prazo esgotado após "+tentativasMaximas+" tentativa(s)." }
    })
    const item = await tx.itemPesquisa.findFirst({
      where: { filaId: id, tentativas: { lt: tentativasMaximas }, OR: [{ status: "PENDENTE" }, expirado] },
      select: { achadoId: true }, orderBy: { ordem: "asc" }
    })
    if (!item) {
      await verificarFim(tx, id)
      return null
    }
    const token = randomUUID()
    await tx.itemPesquisa.update({
      where: { filaId_achadoId: { filaId: id, achadoId: item.achadoId } },
      data: { status: "EM_CURSO", tentativas: { increment: 1 }, inicio, validade: new Date(+inicio + prazoMs), token }
    })
    return { achadoId: item.achadoId, token }
  })
}

async function finalizarItem(db: PrismaClient, id: string, token: string,
  saida: { resultado: string; cacheKey: string } | { erro: string }) {
  await db.$transaction(async tx => {
    // Mesma ordem de travas da reserva. Uma pausa susta novas aquisições, não invalida o trabalho em curso.
    const trava = await tx.filaPesquisa.updateMany({
      where: { id, reserva: campanha.id, status: { in: ["ATIVA", "PAUSADA"] } },
      data: { reserva: campanha.id }
    })
    if (!trava.count) return
    const item = await tx.itemPesquisa.findUnique({ where: { token }, select: { tentativas: true, filaId: true } })
    if (!item || item.filaId !== id) return
    const status = "erro" in saida ? (item.tentativas < tentativasMaximas ? "PENDENTE" : "ERRO") : "OK"
    const fim = new Date()
    await tx.itemPesquisa.updateMany({
      where: { filaId: id, token, status: "EM_CURSO", validade: { gt: fim } },
      data: { erro: null, ...saida, token: null, validade: null, fim: status === "PENDENTE" ? null : fim, status }
    })
    await verificarFim(tx, id)
  })
}

export async function concluirItem(db: PrismaClient, id: string, token: string, resultado: string, cacheKey: string) {
  await finalizarItem(db, id, token, { resultado, cacheKey })
}

export async function falharItem(db: PrismaClient, id: string, token: string, motivo: string) {
  await finalizarItem(db, id, token, { erro: motivo.slice(0, 300) })
}

export async function cache(db: PrismaClient, cacheKey: string): Promise<string | null> {
  const item = await db.itemPesquisa.findFirst({
    where: { cacheKey, status: "OK", fila: { base: { campanhaId: campanha.id } } },
    orderBy: { fim: "desc" }, select: { resultado: true }
  })
  return item?.resultado ?? null
}

export async function concluirFila(db: PrismaClient, id: string, execucaoId: string) {
  await db.filaPesquisa.updateMany({
    where: { id, reserva: campanha.id, status: "PRONTA" },
    data: { status: "CONCLUIDA", reserva: null, execucaoId, fim: new Date() }
  })
}

export async function lerFila(db: PrismaClient, id?: string) {
  return db.filaPesquisa.findFirst({
    where: { id, base: { campanhaId: campanha.id } },
    orderBy: [{ inicio: "desc" }, { id: "desc" }],
    select: {
      id: true, baseId: true, status: true, execucaoId: true, inicio: true, fim: true,
      itens: {
        orderBy: { ordem: "asc" },
        select: { achadoId: true, status: true, resultado: true, erro: true, tentativas: true, inicio: true, fim: true }
      }
    }
  })
}
