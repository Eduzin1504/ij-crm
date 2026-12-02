"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { MetodoPagamento } from "@prisma/client";
import { desmarcarParcelaAction, editarParcelaAction, excluirParcelaAction, criarParcelaAction, marcarParcelaPagaAction } from "@/app/(app)/adm-fin/acoes-financeiro";
import { MensagemErro } from "@/components/erros/mensagem-erro";
import { CAMPO } from "@/components/gg/ui";
import { useAcao } from "@/components/gg/use-acao";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lerValor } from "@/lib/admfin/financeiro";

const L = "grid gap-1.5 text-xs text-fg-mute";
const METODOS: [MetodoPagamento, string][] = [
  ["PIX", "Pix"],
  ["BOLETO", "Boleto"],
  ["TRANSFERENCIA", "Transferência"],
  ["CARTAO", "Cartão"],
];

/** Marcar paga pede a data em que o dinheiro caiu (padrão: hoje). */
export function MarcarPaga({ parcelaId, rotulo, hoje }: { parcelaId: string; rotulo: string; hoje: string }) {
  const [aberto, setAberto] = useState(false);
  const { pendente, erro, rodar } = useAcao();
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAberto(true)}>
        Marcar paga
      </Button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const pagoEm = String(new FormData(e.currentTarget).get("pagoEm"));
              rodar(() => marcarParcelaPagaAction(parcelaId, pagoEm), "marcar a parcela como paga", () => setAberto(false));
            }}
          >
            <DialogHeader>
              <DialogTitle>Parcela {rotulo} paga</DialogTitle>
              <DialogDescription>Grava o pagamento e o lançamento de entrada no caixa (Receita de projeto).</DialogDescription>
            </DialogHeader>
            <label className={L}>
              Caiu em
              <input name="pagoEm" type="date" required max={hoje} defaultValue={hoje} className={CAMPO} />
            </label>
            <MensagemErro falha={erro} className="text-sm" />
            <Button type="submit" disabled={pendente}>
              Confirmar pagamento
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Desmarcar({ parcelaId, rotulo }: { parcelaId: string; rotulo: string }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        variant="ghost"
        size="xs"
        disabled={pendente}
        onClick={() => {
          if (confirm(`Desmarcar o pagamento da parcela ${rotulo}? O lançamento é estornado (não some do livro caixa).`)) rodar(() => desmarcarParcelaAction(parcelaId), "desmarcar o pagamento");
        }}
      >
        Desmarcar
      </Button>
      <MensagemErro falha={erro} />
    </span>
  );
}

export type ParcelaEditavel = { id: string; numero: number; valor: number; vencimento: string | null; marco: string | null; metodo: MetodoPagamento };

/** Nova parcela (com `projetoId`) ou edição de uma não paga (com `atual`). */
export function DialogoParcela({ projetoId, atual, sugestao }: { projetoId: string; atual?: ParcelaEditavel; /** Centavos que faltam para o Valor fechado. */ sugestao?: number }) {
  const [aberto, setAberto] = useState(false);
  const { pendente, erro, setErro, rodar } = useAcao();
  const inicial = atual?.valor ?? (sugestao && sugestao > 0 ? sugestao : null);
  return (
    <>
      {atual ? (
        <Button variant="ghost" size="xs" onClick={() => setAberto(true)}>
          Editar
        </Button>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setAberto(true)}>
          <Plus />
          Parcela
        </Button>
      )}
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const valor = lerValor(String(f.get("valor") ?? ""));
              if (valor === null || valor <= 0) return setErro({ texto: "Valor inválido (positivo)." });
              const dados = { valor, vencimento: String(f.get("vencimento") || "") || null, marco: String(f.get("marco") || "").trim() || null, metodo: String(f.get("metodo")) };
              rodar(() => (atual ? editarParcelaAction(atual.id, dados) : criarParcelaAction(projetoId, dados)), "salvar a parcela", () => setAberto(false));
            }}
          >
            <DialogHeader>
              <DialogTitle>{atual ? `Editar parcela ${atual.numero}` : "Nova parcela"}</DialogTitle>
              <DialogDescription>Sem data? Informe o marco (ex.: assinatura, entrega); a data entra depois.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <label className={L}>
                Valor (R$)
                <input name="valor" required inputMode="decimal" defaultValue={inicial ? (inicial / 100).toFixed(2).replace(".", ",") : ""} className={`${CAMPO} font-mono`} />
              </label>
              <label className={L}>
                Método
                <select name="metodo" defaultValue={atual?.metodo ?? "PIX"} className={CAMPO}>
                  {METODOS.map(([k, t]) => (
                    <option key={k} value={k}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className={L}>
                Vencimento
                <input name="vencimento" type="date" defaultValue={atual?.vencimento ?? ""} className={CAMPO} />
              </label>
              <label className={L}>
                Marco (sem data)
                <input name="marco" maxLength={60} defaultValue={atual?.marco ?? ""} placeholder="assinatura" className={CAMPO} />
              </label>
            </div>
            <MensagemErro falha={erro} className="text-sm" />
            <Button type="submit" disabled={pendente}>
              Salvar parcela
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ExcluirParcela({ parcelaId, rotulo }: { parcelaId: string; rotulo: string }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        variant="ghost"
        size="xs"
        disabled={pendente}
        onClick={() => {
          if (confirm(`Excluir a parcela ${rotulo}? As seguintes são renumeradas.`)) rodar(() => excluirParcelaAction(parcelaId), "excluir a parcela");
        }}
      >
        Excluir
      </Button>
      <MensagemErro falha={erro} />
    </span>
  );
}
