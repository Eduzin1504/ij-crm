"use client";

import { MensagemErro } from "@/components/erros/mensagem-erro";
import { useAcao } from "@/components/gg/use-acao";
import { Button } from "@/components/ui/button";
import { criarContratoAction } from "./actions";

/** "Montar contrato": um por projeto, já preenchido do card e da proposta. */
export function CriarContrato({ projetoId, rotulo = "Montar contrato" }: { projetoId: string; rotulo?: string }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <div className="flex flex-col items-center gap-2">
      <Button type="button" disabled={pendente} onClick={() => rodar(() => criarContratoAction(projetoId), "montar o contrato")}>
        {rotulo}
      </Button>
      <MensagemErro falha={erro} />
    </div>
  );
}
