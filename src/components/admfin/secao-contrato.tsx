import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusContratoBadge } from "@/app/(app)/projetos/[id]/contrato/status-contrato";
import type { PessoaComId } from "@/lib/auth/visibilidade";
import { acessoAoContrato } from "@/lib/contratos/contratos";
import { db } from "@/lib/db";

/**
 * Bloco "Contrato" do detalhe do projeto (server component): status e o link para a tela do
 * contrato. Some para quem não lê o contrato. `projetoId` e o usuário da sessão.
 */
export async function SecaoContrato({ projetoId, usuario }: { projetoId: string; usuario: PessoaComId }) {
  const acesso = await acessoAoContrato(usuario, projetoId);
  if (!acesso?.le) return null;
  const c = await db.contrato.findUnique({ where: { projetoId }, select: { status: true, versao: true, revisoes: { select: { versao: true, parecer: true } } } });
  if (!c && !acesso.edita) return null;
  const pendentes = c ? c.revisoes.filter((r) => r.versao === c.versao && r.parecer === "PENDENTE").length : 0;
  return (
    <section className="rounded-xl border border-border bg-surface p-3" aria-label="Contrato">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-medium">Contrato</h2>
        {c ? <StatusContratoBadge status={c.status} /> : <span className="text-xs text-fg-faint">ainda não montado</span>}
        {c ? <span className="font-mono text-xs text-fg-mute">v{c.versao}</span> : null}
        {pendentes ? <span className="text-xs text-fg-mute">· {pendentes} revisão(ões) pendente(s)</span> : null}
        <span className="flex-1" />
        <Link href={`/projetos/${projetoId}/contrato`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {c ? "Ver contrato" : "Montar contrato"}
        </Link>
      </div>
    </section>
  );
}
