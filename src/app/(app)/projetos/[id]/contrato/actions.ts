"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/atual";
import { criarContrato, marcarEnviado, pedirRevisao, responderRevisao, salvarDados, voltarARascunho } from "@/lib/contratos/contratos";
import { comTratamento } from "@/lib/erros/registrar";

const id = z.string().min(1).max(64);
const lado = z.enum(["VENDAS", "PROJETOS"]);

function revalidar(projetoId: string) {
  revalidatePath(`/projetos/${projetoId}/contrato`);
  revalidatePath(`/projetos/${projetoId}`);
  revalidatePath("/adm-fin/contratos");
}

/** Toda action: sessão, id válido, serviço (que confere o acesso), revalidação. */
function acao(contexto: string, projetoId: string, corpo: (u: Awaited<ReturnType<typeof exigirUsuario>>) => Promise<{ ok: true } | { ok: false; erro: string }>) {
  return comTratamento(contexto, async () => {
    const u = await exigirUsuario();
    if (!id.safeParse(projetoId).success) return { ok: false as const, erro: "Dados inválidos." };
    const r = await corpo(u);
    if (r.ok) revalidar(projetoId);
    return r;
  });
}

export async function criarContratoAction(projetoId: string) {
  return acao("contrato.criar", projetoId, (u) => criarContrato(projetoId, u));
}

export async function salvarDadosAction(projetoId: string, dados: unknown) {
  return acao("contrato.salvar", projetoId, (u) => salvarDados(projetoId, dados, u));
}

export async function pedirRevisaoAction(projetoId: string, lados: string[], mensagem: string) {
  const l = z.array(lado).max(2).safeParse(lados);
  return acao("contrato.pedirRevisao", projetoId, async (u) => (l.success ? pedirRevisao(projetoId, l.data, String(mensagem ?? ""), u) : { ok: false, erro: "Dados inválidos." }));
}

export async function responderRevisaoAction(projetoId: string, ladoBruto: string, aprovar: boolean, comentario: string) {
  const l = lado.safeParse(ladoBruto);
  return acao("contrato.responder", projetoId, async (u) => (l.success ? responderRevisao(projetoId, l.data, aprovar === true, String(comentario ?? ""), u) : { ok: false, erro: "Dados inválidos." }));
}

export async function voltarARascunhoAction(projetoId: string) {
  return acao("contrato.rascunho", projetoId, (u) => voltarARascunho(projetoId, u));
}

export async function marcarEnviadoAction(projetoId: string, para: string) {
  return acao("contrato.enviado", projetoId, (u) => marcarEnviado(projetoId, String(para ?? ""), u));
}
