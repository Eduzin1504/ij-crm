import type { StatusContrato } from "@prisma/client";
import { cn } from "cn";

export const ROTULO_STATUS_CONTRATO: Record<StatusContrato, string> = {
  RASCUNHO: "Rascunho",
  EM_REVISAO: "Em revisão",
  PRONTO_PARA_ASSINATURA: "Pronto para assinatura",
  ENVIADO: "Enviado",
  ASSINADO: "Assinado",
};

const TOM: Record<StatusContrato, string> = {
  RASCUNHO: "border-border-strong text-fg-soft",
  EM_REVISAO: "border-warn/60 text-fg-soft",
  PRONTO_PARA_ASSINATURA: "border-success/60 text-fg-soft",
  ENVIADO: "border-success/60 text-fg-soft",
  ASSINADO: "border-success text-foreground",
};

/** Badge de status do contrato (mesma forma do da proposta). */
export function StatusContratoBadge({ status, className }: { status: StatusContrato; className?: string }) {
  return <span className={cn("inline-flex rounded-full border px-1.5 font-mono text-[10px] leading-4 whitespace-nowrap uppercase", TOM[status], className)}>{ROTULO_STATUS_CONTRATO[status]}</span>;
}
