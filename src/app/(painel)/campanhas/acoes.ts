"use server"
import {exigirUsuario} from "@/lib/sessao"
import {db} from "@/lib/db"
import {processar} from "@/lib/campanhas/orquestrar"

export async function controlar(acao:Parameters<typeof processar>[1],achadoId?:string){
 await exigirUsuario()
 return processar(db,acao,achadoId)
}
