"use client";

import { MensagemErro } from "@/components/erros/mensagem-erro";
import { CAMPO, Painel } from "@/components/gg/ui";
import { useAcao } from "@/components/gg/use-acao";
import { Button } from "@/components/ui/button";
import { lerValor } from "@/lib/admfin/financeiro";
import type { ConfigFin } from "@/lib/admfin/servico";
import { salvarConfigAction } from "../acoes-financeiro";

const L = "grid gap-1.5 text-xs text-fg-mute";
const reais = (c: number) => (c / 100).toFixed(2).replace(".", ",");
const pct = (s: FormDataEntryValue | null) => Number(String(s ?? "").replace(",", "."));

export function FormConfig({ config, fases }: { config: ConfigFin; fases: { chave: string; nome: string }[] }) {
  const { pendente, erro, setErro, rodar } = useAcao();
  return (
    <form
      className="grid max-w-3xl gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const saldoInicial = lerValor(String(f.get("saldoInicial") ?? ""));
        const taxaBoleto = lerValor(String(f.get("taxaBoleto") ?? ""));
        if (saldoInicial === null || taxaBoleto === null) return setErro({ texto: "Valor inválido." });
        rodar(
          () =>
            salvarConfigAction({
              saldoInicial,
              saldoInicialEm: String(f.get("saldoInicialEm")),
              impostoPct: pct(f.get("impostoPct")),
              taxaBoleto,
              taxaCartaoPct: pct(f.get("taxaCartaoPct")),
              chancePorFase: Object.fromEntries(fases.map((x) => [x.chave, Math.round(pct(f.get(`chance_${x.chave}`)))])),
            }),
          "salvar as configurações",
          () => setErro({ texto: "Salvo." }),
        );
      }}
    >
      <Painel titulo="Saldo de partida">
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <label className={L}>
            Saldo inicial (R$)
            <input name="saldoInicial" required inputMode="decimal" defaultValue={reais(config.saldoInicial)} className={`${CAMPO} font-mono`} />
          </label>
          <label className={L}>
            Em
            <input name="saldoInicialEm" type="date" required defaultValue={config.saldoInicialEm} className={CAMPO} />
          </label>
          <p className="text-xs text-fg-faint sm:col-span-2">O saldo do extrato no começo desse dia. O caixa soma os lançamentos realizados dessa data em diante.</p>
        </div>
      </Painel>
      <Painel titulo="Impostos e taxas">
        <div className="grid gap-4 p-4 sm:grid-cols-3">
          <label className={L}>
            Imposto sobre receita (%)
            <input name="impostoPct" required inputMode="decimal" defaultValue={String(config.impostoPct).replace(".", ",")} className={`${CAMPO} font-mono`} />
          </label>
          <label className={L}>
            Taxa por boleto (R$)
            <input name="taxaBoleto" required inputMode="decimal" defaultValue={reais(config.taxaBoleto)} className={`${CAMPO} font-mono`} />
          </label>
          <label className={L}>
            Taxa de cartão (%)
            <input name="taxaCartaoPct" required inputMode="decimal" defaultValue={String(config.taxaCartaoPct).replace(".", ",")} className={`${CAMPO} font-mono`} />
          </label>
        </div>
      </Painel>
      <Painel titulo="Chance de fechar por fase" contagem={fases.length}>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          {fases.map((x) => (
            <label key={x.chave} className="flex items-center justify-between gap-3 text-sm">
              {x.nome}
              <span className="flex items-center gap-1.5">
                <input name={`chance_${x.chave}`} type="number" min={0} max={100} step={5} defaultValue={config.chancePorFase[x.chave] ?? 0} className={`${CAMPO} w-20 text-right font-mono`} />
                <span className="text-fg-mute">%</span>
              </span>
            </label>
          ))}
        </div>
      </Painel>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pendente}>
          Salvar
        </Button>
        <MensagemErro falha={erro} className={erro?.texto === "Salvo." ? "text-fg-mute" : undefined} />
      </div>
    </form>
  );
}
