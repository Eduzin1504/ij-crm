/**
 * Conteúdo do PDF do contrato: as cláusulas de `./clausulas` em blocos do gerador
 * (`@/lib/pdf/gerador`) no modelo do contrato (`@/lib/pdf/templates/contrato`). Puro.
 */
import type { BlocoPdf, DocumentoPdf, Trecho } from "@/lib/pdf/tipos";
import { assinaturas, clausulas, diaPorExtenso, IJ, localEData, TITULO_CONTRATO, type Parte } from "./clausulas";
import type { DadosContrato } from "./estruturado";

const trechos = (partes: Parte[]): Trecho[] => partes.map((x) => (typeof x === "string" ? { texto: x } : "b" in x ? { texto: x.b, negrito: true } : { texto: x.v ?? x.ph }));

export function documentoPdfDoContrato(d: DadosContrato, o: { projeto: string; versao: number; final: boolean; hoje: Date }): DocumentoPdf {
  const blocos: BlocoPdf[] = clausulas(d).map((bl): BlocoPdf => {
    if (bl.tipo === "secao") return { tipo: "titulo", nivel: 2, trechos: [{ texto: bl.texto }] };
    if (bl.tipo === "item") return { tipo: "item", marcador: bl.marcador, nivel: bl.nivel ?? 0, trechos: trechos(bl.partes) };
    return { tipo: "paragrafo", trechos: trechos(bl.partes) };
  });
  const a = assinaturas(d);
  const p = (t: Trecho[]): BlocoPdf => ({ tipo: "paragrafo", semRecuo: true, trechos: t });
  blocos.push(
    p([{ texto: localEData(d) ?? `${d.local || "São Paulo"}, __ de ________ de ____` }]),
    p([{ texto: " " }]),
    p([{ texto: "Representante da Contratada: ", negrito: true }, ...trechos([a.contratada])]),
    p([{ texto: "_______________________________________________" }]),
    p([{ texto: " " }]),
    p([{ texto: "Representante da Contratante: ", negrito: true }, ...trechos([a.contratante])]),
    p([{ texto: "_______________________________________________" }]),
    p([{ texto: " " }]),
    ...a.testemunha.map((t) => p([{ texto: t.rotulo }, ...trechos([t.valor])])),
  );
  const dataCapa = diaPorExtenso(d.data) ?? diaPorExtenso(o.hoje.toISOString().slice(0, 10))!;
  return {
    titulo: TITULO_CONTRATO,
    capa: { titulo: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS -", empresa: d.contratante.razaoSocial || o.projeto, data: `${d.local || "São Paulo"}, ${dataCapa}`, endereco: IJ.enderecoCapa },
    blocos,
    ...(o.final ? {} : { marca: `PRÉVIA v${o.versao}: não enviar ao cliente` }),
    autor: "Inteli Júnior",
    assunto: `Contrato — ${o.projeto} (v${o.versao})`,
  };
}

export function nomeArquivoContrato(projeto: string, versao: number, final: boolean): string {
  const t = projeto.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "projeto";
  return `Contrato - ${t} - v${versao}${final ? "" : " (previa)"}.pdf`;
}
