"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";
import { assinaturas, clausulas, IJ, localEData, TITULO_CONTRATO, type Parte } from "@/lib/contratos/clausulas";
import type { DadosContrato } from "@/lib/contratos/estruturado";

/** Campo preenchido: sublinhado azul; vazio: o marcador do modelo, em amarelo (como no template). */
function Partes({ partes }: { partes: Parte[] }) {
  return (
    <>
      {partes.map((x, i) =>
        typeof x === "string" ? (
          x
        ) : "b" in x ? (
          <b key={i}>{x.b}</b>
        ) : x.v !== null ? (
          <span key={i} className="border-b border-[#2a9fc6] bg-[rgb(76_201_240/0.16)]">
            {x.v}
          </span>
        ) : x.ph ? (
          <span key={i} className="bg-[#fff27a]">
            {x.ph}
          </span>
        ) : null,
      )}
    </>
  );
}

/** A folha do contrato no modelo da IJ: capa (recolhida) e o texto das cláusulas, como o PDF. */
export function FolhaContrato({ dados, projeto }: { dados: DadosContrato; projeto: string }) {
  const [capa, setCapa] = useState(false);
  const data = localEData(dados);
  const a = assinaturas(dados);
  const empresa = dados.contratante.razaoSocial || projeto;
  return (
    <div className="folha-pilha" data-folha>
      <div className="flex min-w-0 items-center gap-3 rounded-[10px] border border-border bg-surface p-2">
        {!capa ? <Image src="/images/contrato/capa.webp" alt="" width={36} height={51} className="shrink-0 rounded-sm bg-white" /> : null}
        <p className="min-w-0 flex-1 truncate text-xs text-fg-soft">
          {TITULO_CONTRATO} · {empresa} · {data ?? "sem data"}
        </p>
        <button type="button" aria-expanded={capa} onClick={() => setCapa((c) => !c)} className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs hover:bg-surface-hover">
          Capa <ChevronDown aria-hidden className={cn("size-3.5 transition-transform", capa && "rotate-180")} />
        </button>
      </div>
      {capa ? (
        <section className="folha folha-capa" aria-label="Capa do contrato">
          <Image src="/images/contrato/capa.webp" alt="" fill sizes="(min-width: 1024px) 700px, 100vw" />
          <div className="absolute top-[63.6%] right-[11.8%] left-[11%] text-right font-[family-name:var(--font-poppins)]" style={{ fontSize: "2.35cqw" }}>
            <b className="block">CONTRATO DE PRESTAÇÃO DE SERVIÇOS -</b>
            <span className="block">{empresa}</span>
            <span className="mt-[1.5cqw] block text-[1.6cqw]">{data ?? "São Paulo, __ de ______ de ____"}</span>
          </div>
          <div className="absolute top-[86%] right-[10%] left-[10%] text-center font-[family-name:var(--font-poppins)] text-[1.5cqw]">{IJ.enderecoCapa}</div>
        </section>
      ) : null}
      <section className="folha folha-corpo" aria-label="Texto do contrato">
        <Image src="/images/contrato/cabecalho.webp" alt="" width={1132} height={155} className="block h-auto w-full" />
        <div className="folha-miolo">
          <h2 className="folha-titulo">{TITULO_CONTRATO}</h2>
          <div className="proposta-texto [&>p]:indent-0">
            {clausulas(dados).map((b, i) =>
              b.tipo === "secao" ? (
                <h3 key={i} className="!mt-[1.4em] !ml-0">
                  {b.texto}
                </h3>
              ) : b.tipo === "item" ? (
                <p key={i} className="flex gap-2 pl-[3.5cqw] !indent-0">
                  <span className="shrink-0">{b.marcador}</span>
                  <span>
                    <Partes partes={b.partes} />
                  </span>
                </p>
              ) : (
                <p key={i}>
                  <Partes partes={b.partes} />
                </p>
              ),
            )}
            <p className="!mt-[2em] text-right">{data ? data : <span className="bg-[#fff27a]">São Paulo, __ de ______ de ____</span>}</p>
            <p className="!mt-[2.5em] text-center">
              <b>Representante da Contratada: </b>
              <Partes partes={[a.contratada]} />
            </p>
            <p className="!mt-[3em] text-center">
              <b>Representante da Contratante: </b>
              <Partes partes={[a.contratante]} />
            </p>
            <div className="!mt-[3em] space-y-1 text-left">
              {a.testemunha.map((t) => (
                <p key={t.rotulo}>
                  {t.rotulo}
                  <Partes partes={[t.valor]} />
                </p>
              ))}
            </div>
          </div>
        </div>
        <Image src="/images/contrato/rodape.webp" alt="" width={760} height={102} className="mt-auto block h-auto w-[67%]" />
      </section>
    </div>
  );
}
