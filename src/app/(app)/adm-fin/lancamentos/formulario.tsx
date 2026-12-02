"use client";

import { useRef } from "react";
import type { MetodoPagamento } from "@prisma/client";
import { MensagemErro } from "@/components/erros/mensagem-erro";
import { CAMPO } from "@/components/gg/ui";
import { useAcao } from "@/components/gg/use-acao";
import { Button } from "@/components/ui/button";
import { lerValor } from "@/lib/admfin/financeiro";
import { criarLancamentoAction, estornarLancamentoAction } from "../acoes-financeiro";

const ROTULO = "grid min-w-0 gap-1.5 font-mono text-[11px] uppercase tracking-eyebrow text-fg-mute";

/** Barra de registro (como no protótipo): valor com sinal, saída negativa. */
export function NovoLancamento({ hoje, categorias, metodos, projetos }: { hoje: string; categorias: string[]; metodos: { valor: MetodoPagamento; rotulo: string }[]; projetos: { id: string; titulo: string }[] }) {
  const { pendente, erro, setErro, rodar } = useAcao();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[9rem_minmax(0,2fr)_minmax(0,1fr)_8rem_minmax(0,1fr)_8rem_auto] md:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const valor = lerValor(String(f.get("valor") ?? ""));
        if (valor === null || valor === 0) return setErro({ texto: "Valor inválido. Saída com sinal de menos: -450,00." });
        rodar(
          () => criarLancamentoAction({ data: String(f.get("data")), descricao: String(f.get("descricao")), categoria: String(f.get("categoria")), metodo: String(f.get("metodo")), projetoId: String(f.get("projetoId") || "") || null, valor, observacao: null }),
          "registrar o lançamento",
          () => form.current?.reset(),
        );
      }}
    >
      <label className={ROTULO}>
        Data
        <input name="data" type="date" required defaultValue={hoje} className={CAMPO} />
      </label>
      <label className={ROTULO}>
        Descrição
        <input name="descricao" required maxLength={200} placeholder="Ex.: honorários do contador" className={`${CAMPO} font-sans normal-case tracking-normal`} />
      </label>
      <label className={ROTULO}>
        Categoria
        <input name="categoria" required maxLength={60} list="categorias-fin" defaultValue="Receita de projeto" className={`${CAMPO} font-sans normal-case tracking-normal`} />
        <datalist id="categorias-fin">
          {categorias.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className={ROTULO}>
        Método
        <select name="metodo" className={`${CAMPO} font-sans normal-case tracking-normal`}>
          {metodos.map((m) => (
            <option key={m.valor} value={m.valor}>
              {m.rotulo}
            </option>
          ))}
        </select>
      </label>
      <label className={ROTULO}>
        Projeto
        <select name="projetoId" className={`${CAMPO} font-sans normal-case tracking-normal`}>
          <option value="">—</option>
          {projetos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.titulo}
            </option>
          ))}
        </select>
      </label>
      <label className={ROTULO}>
        Valor
        <input name="valor" required inputMode="decimal" placeholder="-450,00" className={`${CAMPO} font-mono tabular`} />
      </label>
      <Button type="submit" disabled={pendente}>
        Registrar
      </Button>
      <MensagemErro falha={erro} className="md:col-span-7" />
    </form>
  );
}

export function BotaoEstornar({ id, descricao }: { id: string; descricao: string }) {
  const { pendente, erro, rodar } = useAcao();
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        variant="ghost"
        size="xs"
        disabled={pendente}
        onClick={() => {
          if (confirm(`Estornar "${descricao}"? Vira um lançamento contrário com a data de hoje.`)) rodar(() => estornarLancamentoAction(id), "estornar o lançamento");
        }}
      >
        Estornar
      </Button>
      <MensagemErro falha={erro} />
    </span>
  );
}
