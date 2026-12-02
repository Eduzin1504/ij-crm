"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { FrequenciaRecorrencia, MetodoPagamento } from "@prisma/client";
import { MensagemErro } from "@/components/erros/mensagem-erro";
import { CAMPO } from "@/components/gg/ui";
import { useAcao } from "@/components/gg/use-acao";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lerValor } from "@/lib/admfin/financeiro";
import { alternarRecorrenciaAction, criarLancamentoAction, salvarRecorrenciaAction } from "../acoes-financeiro";

export type RecorrenciaForm = { id: string; nome: string; valor: number; frequencia: FrequenciaRecorrencia; dia: number; mes: number | null; metodo: MetodoPagamento; categoria: string; responsavelId: string | null; inicio: string; fim: string | null; ativo: boolean };
type Opcoes = { metodos: { valor: MetodoPagamento; rotulo: string }[]; pessoas: { id: string; nome: string }[]; categorias: string[]; hoje: string };

const L = "grid gap-1.5 text-xs text-fg-mute";
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Novo gasto recorrente (sem `atual`) ou edição. */
export function DialogoRecorrencia({ atual, opcoes }: { atual?: RecorrenciaForm; opcoes: Opcoes }) {
  const [aberto, setAberto] = useState(false);
  const [freq, setFreq] = useState<FrequenciaRecorrencia>(atual?.frequencia ?? "MENSAL");
  const { pendente, erro, setErro, rodar } = useAcao();
  return (
    <>
      {atual ? (
        <Button variant="ghost" size="xs" onClick={() => setAberto(true)}>
          Editar
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setAberto(true)}>
          <Plus />
          Gasto recorrente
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
              if (valor === null || valor <= 0) return setErro({ texto: "Valor inválido (positivo, ex.: 450,00)." });
              const fim = String(f.get("fim") || "") || null;
              rodar(
                () =>
                  salvarRecorrenciaAction(atual?.id ?? null, {
                    nome: String(f.get("nome")),
                    valor,
                    frequencia: freq,
                    dia: Number(f.get("dia")),
                    mes: freq === "MENSAL" ? null : Number(f.get("mes")),
                    metodo: String(f.get("metodo")),
                    categoria: String(f.get("categoria")),
                    responsavelId: String(f.get("responsavelId") || "") || null,
                    inicio: String(f.get("inicio")),
                    fim,
                  }),
                "salvar o gasto recorrente",
                () => setAberto(false),
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>{atual ? `Editar ${atual.nome}` : "Novo gasto recorrente"}</DialogTitle>
            </DialogHeader>
            <label className={L}>
              Nome
              <input name="nome" required maxLength={120} defaultValue={atual?.nome} placeholder="Ex.: Contador" className={CAMPO} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={L}>
                Valor (R$)
                <input name="valor" required inputMode="decimal" defaultValue={atual ? (atual.valor / 100).toFixed(2).replace(".", ",") : ""} placeholder="450,00" className={`${CAMPO} font-mono`} />
              </label>
              <label className={L}>
                Categoria
                <input name="categoria" required maxLength={60} list="categorias-rec" defaultValue={atual?.categoria} className={CAMPO} />
                <datalist id="categorias-rec">
                  {opcoes.categorias.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className={L}>
                Frequência
                <select value={freq} onChange={(e) => setFreq(e.target.value as FrequenciaRecorrencia)} className={CAMPO}>
                  <option value="MENSAL">Mensal</option>
                  <option value="TRIMESTRAL">Trimestral</option>
                  <option value="ANUAL">Anual</option>
                </select>
              </label>
              <label className={L}>
                Dia
                <input name="dia" type="number" min={1} max={31} required defaultValue={atual?.dia ?? 10} className={CAMPO} />
              </label>
              {freq !== "MENSAL" ? (
                <label className={L}>
                  {freq === "ANUAL" ? "Mês" : "Mês de referência"}
                  <select name="mes" defaultValue={atual?.mes ?? Number(opcoes.hoje.slice(5, 7))} className={CAMPO}>
                    {MESES.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className={L}>
                Método
                <select name="metodo" defaultValue={atual?.metodo ?? "BOLETO"} className={CAMPO}>
                  {opcoes.metodos.map((m) => (
                    <option key={m.valor} value={m.valor}>
                      {m.rotulo}
                    </option>
                  ))}
                </select>
              </label>
              <label className={L}>
                Responsável
                <select name="responsavelId" defaultValue={atual?.responsavelId ?? ""} className={CAMPO}>
                  <option value="">—</option>
                  {opcoes.pessoas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className={L}>
                Início
                <input name="inicio" type="date" required defaultValue={atual?.inicio ?? opcoes.hoje} className={CAMPO} />
              </label>
              <label className={L}>
                Fim (opcional)
                <input name="fim" type="date" defaultValue={atual?.fim ?? ""} className={CAMPO} />
              </label>
            </div>
            <MensagemErro falha={erro} className="text-sm" />
            <Button type="submit" disabled={pendente}>
              Salvar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Desativar some com os previstos e lembretes (nunca apaga). */
export function AlternarRecorrencia({ id, ativo }: { id: string; ativo: boolean }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <>
      <Button variant="ghost" size="xs" disabled={pendente} onClick={() => rodar(() => alternarRecorrenciaAction(id, !ativo), ativo ? "desativar" : "reativar")}>
        {ativo ? "Desativar" : "Reativar"}
      </Button>
      <MensagemErro falha={erro} />
    </>
  );
}

/** Pagou o gasto do mês: lançamento de saída ligado à recorrência (some dos previstos e dos lembretes do mês). */
export function LancarRecorrencia({ r, hoje }: { r: Pick<RecorrenciaForm, "id" | "nome" | "valor" | "metodo" | "categoria">; hoje: string }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <>
      <Button
        variant="ghost"
        size="xs"
        disabled={pendente}
        onClick={() => {
          if (confirm(`Lançar ${r.nome} pago hoje (R$ ${(r.valor / 100).toFixed(2).replace(".", ",")})?`))
            rodar(() => criarLancamentoAction({ data: hoje, descricao: r.nome, valor: -r.valor, categoria: r.categoria, metodo: r.metodo, projetoId: null, recorrenciaId: r.id, observacao: null }), "lançar o pagamento");
        }}
      >
        Lançar
      </Button>
      <MensagemErro falha={erro} />
    </>
  );
}
