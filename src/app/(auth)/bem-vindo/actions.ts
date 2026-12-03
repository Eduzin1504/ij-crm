"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth/atual";
import { confirmarPrimeiroAcesso, type ErroPrimeiroAcesso } from "@/lib/auth/primeiro-acesso";
import { comTratamentoForm } from "@/lib/erros/registrar";

/** `nome`/`telefone` voltam para o form não perder o que a pessoa digitou. */
export type EstadoBemVindo = { erro?: string; telefoneEmUso?: true; nome?: string; telefone?: string } | undefined;

// Só estes campos são lidos: papel, área, cargos ou posição num FormData forjado são ignorados.
const schema = z.object({
  nome: z.string().trim().max(200),
  telefone: z.string().trim().max(40),
  semTelefone: z.boolean(),
});

const MENSAGEM: Record<ErroPrimeiroAcesso, string> = {
  NOME_CURTO: "Nome muito curto.",
  TELEFONE_OBRIGATORIO: "Informe seu WhatsApp.",
  TELEFONE_INVALIDO: "Telefone inválido. Use DDD + número.",
  TELEFONE_EM_USO: "Esse número já está em outra conta. Avise a Gestão.",
};

export async function confirmarPrimeiroAcessoAction(_prev: EstadoBemVindo, form: FormData): Promise<EstadoBemVindo> {
  return comTratamentoForm("bemVindo.confirmar", async (): Promise<EstadoBemVindo> => {
    const eu = await exigirUsuario();
    const parsed = schema.safeParse({ nome: form.get("nome") ?? "", telefone: form.get("telefone") ?? "", semTelefone: form.get("semTelefone") === "1" });
    if (!parsed.success) return { erro: "Dados inválidos." };
    const r = await confirmarPrimeiroAcesso(eu, parsed.data);
    if (!r.ok) {
      return { erro: MENSAGEM[r.erro], nome: parsed.data.nome, telefone: parsed.data.telefone, ...(r.erro === "TELEFONE_EM_USO" ? { telefoneEmUso: true as const } : {}) };
    }
    revalidatePath("/", "layout");
    redirect("/");
  });
}
