/**
 * Primeiro rascunho do contrato: Empresa e Contato do card, a parte estruturada da proposta
 * (cronograma e investimento) e o organograma (Presidência e Gerência de Contratos). Puro.
 */
import { duracaoEmDias, type Estruturado } from "@/lib/propostas/estruturado";
import { valorParaCampo } from "@/lib/projetos/terminal-regras";
import { DADOS_VAZIOS, formatarCnpj, type Artefato, type DadosContrato, type ParcelaContrato } from "./estruturado";

export type OrigemContrato = {
  titulo: string;
  empresa: { nome: string; cnpj: string | null; cidade: string | null; estado: string | null } | null;
  contato: { nome: string; cargo: string | null } | null;
  cidade: string | null;
  estado: string | null;
  /** "24300.00" */
  valorFechado: string | null;
  proposta: Estruturado | null;
  presidente: string | null;
  gerenteContratos: string | null;
};

/** Duração da entrega em semanas (só quando dá número inteiro de semanas). */
function semanas(duracao: string | null): string {
  const dias = duracao ? duracaoEmDias(duracao) : null;
  return dias !== null && dias % 7 === 0 ? String(dias / 7) : "";
}

export function dadosIniciais(o: OrigemContrato): DadosContrato {
  const e = o.proposta;
  const artefatos: Artefato[] = (e?.entregas ?? []).map((x) => ({ titulo: x.titulo, itens: [], semanas: semanas(x.duracao), valor: valorParaCampo(x.valor) }));
  const valor = o.valorFechado ?? e?.valor ?? null;
  const somaSemanas = artefatos.reduce((a, x) => a + (Number(x.semanas) || 0), 0);
  const prazo = somaSemanas || (e?.prazoDias ? Math.ceil(e.prazoDias / 7) : 0);
  // Entregas com valor viram uma parcela cada (paga na entrega); senão, uma parcela só, na assinatura.
  const comValor = artefatos.filter((a) => a.valor);
  const parcelas: ParcelaContrato[] = comValor.length
    ? comValor.map((a) => ({ valor: a.valor, marco: `na entrega do artefato ${a.titulo}`, data: "" }))
    : valor
      ? [{ valor: valorParaCampo(valor), marco: "na assinatura do contrato", data: "" }]
      : [];
  return {
    ...DADOS_VAZIOS,
    contratante: {
      ...DADOS_VAZIOS.contratante,
      razaoSocial: o.empresa?.nome ?? "",
      cnpj: o.empresa?.cnpj ? formatarCnpj(o.empresa.cnpj) : "",
      cidade: o.empresa?.cidade ?? o.cidade ?? "",
      uf: o.empresa?.estado ?? o.estado ?? "",
      repNome: o.contato?.nome ?? "",
      repCargo: o.contato?.cargo ?? "",
    },
    contratada: { ...DADOS_VAZIOS.contratada, repNome: o.presidente ?? "" },
    objeto: e?.escopoResumo ?? "",
    artefatos,
    prazoSemanas: prazo ? String(prazo) : "",
    pagamento: { ...DADOS_VAZIOS.pagamento, valorTotal: valorParaCampo(valor), parcelas },
    testemunha: { ...DADOS_VAZIOS.testemunha, nome: o.gerenteContratos ?? "" },
  };
}

/**
 * Onde o contrato diverge da proposta (caixa "Diferenças da proposta" do revisor). `ok` = igual.
 */
export function diferencasDaProposta(d: DadosContrato, e: Estruturado | null): { texto: string; detalhe: string; ok: boolean }[] {
  if (!e) return [];
  const out: { texto: string; detalhe: string; ok: boolean }[] = [];
  const valorProposta = valorParaCampo(e.valor);
  out.push({ texto: "Valor total", detalhe: `proposta: ${valorProposta || "sem valor"}`, ok: valorProposta === d.pagamento.valorTotal });
  out.push({ texto: `Artefatos (${d.artefatos.length})`, detalhe: `proposta: ${e.entregas.length} entregas`, ok: d.artefatos.length === e.entregas.length });
  e.entregas.forEach((x, i) => {
    const a = d.artefatos[i];
    const sem = semanas(x.duracao);
    if (a && sem && a.semanas !== sem) out.push({ texto: `Artefato ${i + 1}: ${a.semanas || "?"} semanas`, detalhe: `proposta: ${sem} semanas`, ok: false });
  });
  if (e.prazoDias) {
    const sem = Math.ceil(e.prazoDias / 7);
    out.push({ texto: `Prazo: ${d.prazoSemanas || "?"} semanas`, detalhe: `proposta: ${e.prazoDias} dias`, ok: String(sem) === d.prazoSemanas });
  }
  return out;
}
