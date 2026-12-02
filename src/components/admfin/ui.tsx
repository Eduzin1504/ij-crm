/**
 * Peças do Financeiro sobre os primitivos do painel (`painel/secoes`): a faixa de números
 * (uma borda só, divisórias internas, valor nunca quebra), o ponto de status e o gráfico de
 * barras em HTML/CSS (sem biblioteca, como o painel). Cor funcional só no ponto.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";
import { fmtDinheiro } from "@/lib/ranking/formatar";

/** Centavos → "R$ 1.234,56"; `sinal`: "+R$"/"-R$". */
export function R(c: number, sinal = false): string {
  const s = fmtDinheiro(Math.abs(c) / 100);
  return c < 0 ? `-${s}` : sinal && c > 0 ? `+${s}` : s;
}
const MIL = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
/** Centavos → "6,2 mil" / "450" (eixo e células apertadas). */
export function Rk(c: number): string {
  const v = c / 100;
  return Math.abs(v) >= 1000 ? `${MIL.format(v / 1000)} mil` : MIL.format(Math.round(v));
}
export const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

export type TomPonto = "ok" | "warn" | "danger" | "mute" | "info";
const COR: Record<TomPonto, string> = { ok: "bg-success", warn: "bg-warn", danger: "bg-danger", mute: "bg-fg-faint", info: "bg-chart-4" };

export function Ponto({ tom, children }: { tom: TomPonto; children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", COR[tom])} />
      {children}
    </span>
  );
}

export type ItemFaixa = { rotulo: string; valor: string; dica?: ReactNode; ponto?: TomPonto };

/** Faixa de números: um bloco com divisórias (2 colunas no celular). */
export function Faixa({ itens }: { itens: ItemFaixa[] }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: itens.length }}>
      {itens.map((i, k) => (
        <div key={i.rotulo} className={cn("min-w-0 px-4 py-3.5", k % 2 === 1 && "border-l border-border", k >= 2 && "border-t border-border lg:border-t-0", k > 0 && "lg:border-l")}>
          <p className="eyebrow flex items-center gap-1.5">
            {i.ponto ? <span aria-hidden className={cn("size-2 shrink-0 rounded-full", COR[i.ponto])} /> : null}
            {i.rotulo}
          </p>
          <p className="mt-2 truncate font-mono text-xl font-semibold whitespace-nowrap tabular" title={i.valor}>
            {i.valor}
          </p>
          {i.dica ? <p className="mt-1 truncate text-xs text-fg-faint">{i.dica}</p> : null}
        </div>
      ))}
    </div>
  );
}

/** Teto "redondo" do eixo (1, 2, 2,5, 5, 10 × 10ⁿ). */
function teto(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export type SerieBarras = { nome: string; classe: string; valores: number[] };
export const HACHURA = "repeating-linear-gradient(135deg, var(--fg-faint) 0 2px, transparent 2px 5px)";

/**
 * Barras verticais (centavos). `previstoDesde`: índice a partir do qual a barra é hachurada;
 * `destaque`: rótulo do mês atual em coral. Valores negativos aparecem como barra vazia (o
 * `title` mostra o número).
 */
export function GraficoBarras({ rotulos, series, previstoDesde, destaque, legenda }: { rotulos: string[]; series: SerieBarras[]; previstoDesde?: number; destaque?: number; legenda: ReactNode }) {
  const max = teto(Math.max(0, ...series.flatMap((s) => s.valores)));
  const ticks = [4, 3, 2, 1, 0].map((i) => (max * i) / 4);
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap gap-4 text-xs text-fg-mute">{legenda}</div>
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2">
        <div className="relative h-48">
          {ticks.map((t, i) => (
            <span key={i} className="absolute right-0 -translate-y-1/2 font-mono text-[10px] text-fg-faint tabular" style={{ top: `${(i / 4) * 100}%` }}>
              {t === 0 ? "0" : Rk(t)}
            </span>
          ))}
        </div>
        <div className="relative h-48">
          {ticks.map((_, i) => (
            <div key={i} aria-hidden className="absolute inset-x-0 border-t border-border/70" style={{ top: `${(i / 4) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {rotulos.map((r, i) => (
              <div key={r + i} className="flex h-full flex-1 items-end justify-center gap-1 px-1">
                {series.map((s) => {
                  const v = s.valores[i] ?? 0;
                  const prev = previstoDesde !== undefined && i >= previstoDesde;
                  return (
                    <div
                      key={s.nome}
                      title={`${r} · ${s.nome}${prev ? " (previsto)" : ""}: ${R(v)}`}
                      className={cn("w-full max-w-9 rounded-t-sm", prev ? "border border-fg-faint" : s.classe)}
                      style={{ height: `${(Math.max(0, v) / max) * 100}%`, background: prev ? HACHURA : undefined }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <span />
        <div className="mt-2 flex">
          {rotulos.map((r, i) => (
            <span key={r + i} className={cn("flex-1 text-center text-xs", i === destaque ? "text-primary" : "text-fg-mute")}>
              {r}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ItemLegenda({ classe, estilo, children }: { classe?: string; estilo?: CSSProperties; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={cn("inline-block h-2 w-3.5 rounded-sm", classe)} style={estilo} />
      {children}
    </span>
  );
}
