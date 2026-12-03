/**
 * Primeiro acesso de conta convidada (`perfilConfirmadoEm` nulo): a própria pessoa confere o nome
 * e informa o WhatsApp em /bem-vindo. Só nome e telefone passam por aqui (`atualizarUsuario` com
 * esses dois campos): papel, área, cargos e posição continuam sendo de quem cadastra.
 *
 * WhatsApp é obrigatório porque o bot do grupo reconhece a pessoa pelo número. Exceção: o número já
 * está em outra conta (ex.: membro antigo voltando com email novo; a coluna é única, inclusive
 * entre contas desativadas). Aí `semTelefone` deixa entrar sem número, para ninguém ficar preso;
 * a Gestão resolve o número depois. `semTelefone` com número livre não pula nada.
 */
import { db } from "@/lib/db";
import type { UsuarioSessao } from "./sessao";
import { atualizarUsuario } from "./usuarios";

export type ErroPrimeiroAcesso = "NOME_CURTO" | "TELEFONE_OBRIGATORIO" | "TELEFONE_INVALIDO" | "TELEFONE_EM_USO";
export type ResultadoPrimeiroAcesso = { ok: true } | { ok: false; erro: ErroPrimeiroAcesso };

export async function confirmarPrimeiroAcesso(
  eu: Pick<UsuarioSessao, "id" | "papel" | "perfilConfirmadoEm">,
  dados: { nome: string; telefone: string; semTelefone?: boolean },
  agora: Date = new Date(),
): Promise<ResultadoPrimeiroAcesso> {
  // Já confirmado (duplo clique, outra aba): nada a fazer. A sessão pode estar velha, então o
  // banco decide de novo no `updateMany` lá embaixo.
  if (eu.perfilConfirmadoEm) return { ok: true };
  const pendente = await db.usuario.findUnique({ where: { id: eu.id }, select: { perfilConfirmadoEm: true } });
  if (!pendente || pendente.perfilConfirmadoEm) return { ok: true };

  const nome = dados.nome.trim();
  if (nome.length < 2) return { ok: false, erro: "NOME_CURTO" };
  if (dados.telefone.trim() === "") return { ok: false, erro: "TELEFONE_OBRIGATORIO" };

  const ator = { id: eu.id, papel: eu.papel };
  let semTelefone = false;
  let r = await atualizarUsuario(eu.id, { nome, telefone: dados.telefone }, ator);
  if (!r.ok && r.erro === "TELEFONE_EM_USO" && dados.semTelefone === true) {
    semTelefone = true;
    r = await atualizarUsuario(eu.id, { nome }, ator);
  }
  if (!r.ok) {
    if (r.erro === "TELEFONE_INVALIDO" || r.erro === "TELEFONE_EM_USO") return { ok: false, erro: r.erro };
    throw new Error(`primeiro acesso: ${r.erro}`);
  }

  await db.$transaction(async (tx) => {
    await tx.usuario.updateMany({ where: { id: eu.id, perfilConfirmadoEm: null }, data: { perfilConfirmadoEm: agora } });
    // A ficha do G&G nasceu com o nome digitado por quem cadastrou: a correção do dono vale nos dois lugares.
    await tx.membro.updateMany({ where: { usuarioId: eu.id }, data: { nome } });
  });
  console.info(`[auditoria] usuario.${semTelefone ? "primeiro_acesso_sem_telefone" : "primeiro_acesso"} usuario=${eu.id}`);
  return { ok: true };
}
