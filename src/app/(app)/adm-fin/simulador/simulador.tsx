"use client";

import { useState } from "react";
import Link from "next/link";
import type { MetodoPagamento } from "@prisma/client";
import { cn } from "cn";
import { Faixa, ItemLegenda, R, Rk } from "@/components/admfin/ui";
import { CAMPO } from "@/components/gg/ui";
import { Secao, TD, TDN, Tabela } from "@/components/painel/secoes";
import { PLANOS, fluxoCerto, rotuloMes, simular, type ModoLead, type ParametrosSim, type Plano, type Previsto } from "@/lib/admfin/financeiro";

type LeadIn = { id: string; titulo: string; fase: string; orcamento: number; chance: number; mesFecha: number };
type Lead = LeadIn & { modo: ModoLead; plano: Plano; metodo: MetodoPagamento };

const HORIZONTES = [6, 9, 12] as const;
const METODOS: [MetodoPagamento, string][] = [
  ["PIX", "Pix"],
  ["BOLETO", "Boleto"],
  ["CARTAO", "Cartão"],
];
const MODOS: [ModoLead, string][] = [
  ["auto", "Pela chance"],
  ["sim", "Fecha"],
  ["nao", "Não fecha"],
];
const ROTULO = "grid gap-1.5 font-mono text-[11px] uppercase tracking-eyebrow text-fg-mute";
const SEG = "rounded-md px-2.5 py-1 font-mono text-xs uppercase tracking-eyebrow transition-colors";
const SEL = cn(CAMPO, "h-7 w-auto px-1.5 text-xs");

const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** Linhas do saldo projetado (SVG, sem biblioteca), com o valor final de cada cenário à direita. */
function Linhas({ rotulos, series }: { rotulos: string[]; series: { nome: string; cor: string; v: number[] }[] }) {
  const W = 900, H = 240, m = { t: 12, r: 76, b: 26, l: 60 };
  const todos = series.flatMap((s) => s.v);
  const bruto = (Math.max(...todos.map(Math.abs), 1) / 4) || 1;
  const p = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= bruto)!;
  const lo = Math.min(0, Math.floor(Math.min(...todos) / passo) * passo);
  const hi = Math.max(passo, Math.ceil(Math.max(...todos) / passo) * passo);
  const x = (i: number) => m.l + (i * (W - m.l - m.r)) / Math.max(1, rotulos.length - 1);
  const y = (v: number) => m.t + ((hi - v) / (hi - lo)) * (H - m.t - m.b);
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-6; v += passo) ticks.push(v);
  let ultimo = -99;
  const finais = series
    .map((s) => ({ s, yy: y(s.v.at(-1)!) }))
    .sort((a, b) => a.yy - b.yy)
    .map((e) => ({ ...e, yy: (ultimo = Math.max(e.yy, ultimo + 14)) }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Saldo projetado por cenário" className="h-auto w-full">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className="stroke-border" />
          <text x={m.l - 8} y={y(v) + 4} textAnchor="end" className="fill-fg-faint font-mono text-[10.5px]">
            {v === 0 ? "0" : Rk(v)}
          </text>
        </g>
      ))}
      {rotulos.map((r, i) => (
        <text key={r} x={x(i)} y={H - 6} textAnchor="middle" className="fill-fg-mute text-[11px]">
          {r}
        </text>
      ))}
      {series.map((s) => (
        <g key={s.nome}>
          <path d={`M${s.v.map((v, i) => `${x(i)},${y(v)}`).join("L")}`} fill="none" stroke={s.cor} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
            <title>{s.nome}</title>
          </path>
          <circle cx={x(s.v.length - 1)} cy={y(s.v.at(-1)!)} r={4} fill={s.cor} />
        </g>
      ))}
      {finais.map((e) => (
        <text key={e.s.nome} x={W - m.r + 10} y={e.yy + 4} className="fill-fg-soft font-mono text-[11px]">
          {Rk(e.s.v.at(-1)!)}
        </text>
      ))}
    </svg>
  );
}

export function Simulador({ saldo, meses, previstos, padrao, leads: leadsIn }: { saldo: number; meses: string[]; previstos: Previsto[]; padrao: ParametrosSim; leads: LeadIn[] }) {
  const [imposto, setImposto] = useState(String(padrao.impostoPct));
  const [boleto, setBoleto] = useState((padrao.taxaBoleto / 100).toFixed(2));
  const [cartao, setCartao] = useState(String(padrao.taxaCartaoPct));
  const [horizonte, setHorizonte] = useState<number>(6);
  const [leads, setLeads] = useState<Lead[]>(() => leadsIn.map((l) => ({ ...l, modo: "auto", plano: "50_50", metodo: "PIX" })));
  const muda = (i: number, d: Partial<Lead>) => setLeads((ls) => ls.map((l, k) => (k === i ? { ...l, ...d } : l)));

  const params: ParametrosSim = { impostoPct: num(imposto), taxaBoleto: Math.round(num(boleto) * 100), taxaCartaoPct: num(cartao) };
  const ms = meses.slice(0, horizonte);
  const rotulos = ms.map((m) => rotuloMes(m, true));
  const r = simular(saldo, fluxoCerto(previstos, ms, params), leads, params);
  const fim = rotulos.at(-1)!;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end gap-5 border-b border-border pb-6">
        <label className={ROTULO}>
          Imposto sobre receita
          <span className="flex items-center gap-1.5">
            <input value={imposto} onChange={(e) => setImposto(e.target.value)} inputMode="decimal" className={cn(CAMPO, "w-20 font-mono")} />
            <span className="text-fg-mute">%</span>
          </span>
        </label>
        <label className={ROTULO}>
          Taxa boleto
          <span className="flex items-center gap-1.5">
            <span className="text-fg-mute">R$</span>
            <input value={boleto} onChange={(e) => setBoleto(e.target.value)} inputMode="decimal" className={cn(CAMPO, "w-20 font-mono")} />
          </span>
        </label>
        <label className={ROTULO}>
          Taxa cartão
          <span className="flex items-center gap-1.5">
            <input value={cartao} onChange={(e) => setCartao(e.target.value)} inputMode="decimal" className={cn(CAMPO, "w-20 font-mono")} />
            <span className="text-fg-mute">%</span>
          </span>
        </label>
        <div className={ROTULO}>
          Horizonte
          <div role="group" aria-label="Horizonte" className="flex items-center rounded-lg border border-border bg-surface p-0.5">
            {HORIZONTES.map((h) => (
              <button key={h} type="button" aria-pressed={h === horizonte} onClick={() => setHorizonte(h)} className={cn(SEG, h === horizonte ? "bg-surface-strong text-foreground" : "text-fg-mute hover:text-foreground")}>
                {h} meses
              </button>
            ))}
          </div>
        </div>
        <p className="max-w-[34ch] text-xs text-fg-faint">
          Padrões em <Link href="/adm-fin/configuracoes" className="underline underline-offset-2 hover:text-fg-mute">Configurações</Link>. Mudar aqui não grava.
        </p>
      </div>

      <Secao titulo="cenários" pergunta="Quanto teremos em caixa?" id="cenarios" definicoes={["Só o certo: saldo de hoje + parcelas a receber com data (líquidas de imposto e taxa) − gastos recorrentes.", "Esperado: + cada lead × chance da fase (Fecha = 100%, Não fecha = 0%), no plano e no mês escolhidos.", "Otimista: todo lead que não está em Não fecha, a 100%."]}>
        <Faixa
          itens={[
            { rotulo: `Só o certo · ${fim}`, valor: R(r.certo.at(-1)!), dica: r.negativoEm !== null ? `fica negativo em ${rotulos[r.negativoEm]}` : "parcelas com data e fixos", ponto: r.negativoEm !== null ? "danger" : undefined },
            { rotulo: `Esperado · ${fim}`, valor: R(r.esperado.at(-1)!), dica: "ponderado pela chance" },
            { rotulo: `Otimista · ${fim}`, valor: R(r.otimista.at(-1)!), dica: "todos os que não estão em Não fecha" },
            { rotulo: "Entra no esperado", valor: R(r.entraEsperado), dica: "líquido de imposto e taxas" },
          ]}
        />
        <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap gap-4 text-xs text-fg-mute">
            <ItemLegenda classe="bg-fg-mute">Só o certo</ItemLegenda>
            <ItemLegenda classe="bg-primary">Esperado</ItemLegenda>
            <ItemLegenda classe="bg-chart-4">Otimista</ItemLegenda>
          </div>
          <Linhas
            rotulos={rotulos}
            series={[
              { nome: "Otimista", cor: "var(--chart-4)", v: r.otimista },
              { nome: "Esperado", cor: "var(--primary)", v: r.esperado },
              { nome: "Só o certo", cor: "var(--fg-mute)", v: r.certo },
            ]}
          />
        </div>
      </Secao>

      <Secao titulo="leads abertos" pergunta="O que entra na conta?" id="leads" definicoes={["Cards de Vendas fora das fases terminais e com Orçamento previsto. A chance padrão de cada fase fica nas Configurações.", "Líquido esperado: todas as parcelas do plano, menos imposto e taxa, × peso do cenário."]}>
        <Tabela
          minimo="72rem"
          cabecalho={[{ rotulo: "Lead" }, { rotulo: "Fase" }, { rotulo: "Orçamento previsto", numerica: true }, { rotulo: "Chance", numerica: true }, { rotulo: "Cenário" }, { rotulo: "Fecha em" }, { rotulo: "Plano" }, { rotulo: "Método" }, { rotulo: "Líquido esperado", numerica: true }]}
        >
          {leads.length === 0 ? (
            <tr>
              <td colSpan={9} className={cn(TD, "text-fg-mute")}>
                Nenhum lead aberto com Orçamento previsto.
              </td>
            </tr>
          ) : (
            leads.map((l, i) => (
              <tr key={l.id} className="border-b border-border last:border-0">
                <td className={TD}>
                  <Link href={`/projetos/${l.id}`} className="hover:underline">
                    {l.titulo}
                  </Link>
                </td>
                <td className={cn(TD, "text-fg-mute")}>{l.fase}</td>
                <td className={cn(TDN, "whitespace-nowrap")}>{R(l.orcamento)}</td>
                <td className={cn(TDN, "whitespace-nowrap")}>
                  <input type="number" min={0} max={100} step={5} value={l.chance} onChange={(e) => muda(i, { chance: num(e.target.value) })} aria-label={`Chance de ${l.titulo}`} className={cn(SEL, "w-16 text-right font-mono")} />
                  <span className="ml-1 text-fg-mute">%</span>
                </td>
                <td className={TD}>
                  <div role="group" aria-label="Cenário" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
                    {MODOS.map(([k, t]) => (
                      <button key={k} type="button" aria-pressed={l.modo === k} onClick={() => muda(i, { modo: k })} className={cn("rounded-md px-2 py-0.5 text-xs whitespace-nowrap", l.modo === k ? "bg-surface-strong text-foreground" : "text-fg-mute hover:text-foreground")}>
                        {t}
                      </button>
                    ))}
                  </div>
                </td>
                <td className={TD}>
                  <select value={l.mesFecha} onChange={(e) => muda(i, { mesFecha: Number(e.target.value) })} aria-label="Mês em que fecha" className={SEL}>
                    {rotulos.map((m, k) => (
                      <option key={m} value={k}>
                        {m}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={TD}>
                  <select value={l.plano} onChange={(e) => muda(i, { plano: e.target.value as Plano })} aria-label="Plano" className={SEL}>
                    {(Object.keys(PLANOS) as Plano[]).map((k) => (
                      <option key={k} value={k}>
                        {PLANOS[k].rotulo}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={TD}>
                  <select value={l.metodo} onChange={(e) => muda(i, { metodo: e.target.value as MetodoPagamento })} aria-label="Método" className={SEL}>
                    {METODOS.map(([k, t]) => (
                      <option key={k} value={k}>
                        {t}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={cn(TDN, "whitespace-nowrap")}>{R(r.porLead[l.id] ?? 0)}</td>
              </tr>
            ))
          )}
        </Tabela>
      </Secao>
    </div>
  );
}
