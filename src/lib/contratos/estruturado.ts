/**
 * Dados do contrato (`contrato.estruturado`): os campos amarelos do modelo oficial
 * (template_contrato.pdf). Gravado do jeito que o formulário edita — tudo texto, "" = vazio,
 * dinheiro no formato BR ("24.300,00"), dias "AAAA-MM-DD" — para não haver camada de conversão;
 * os números são lidos só onde se calcula (checklist, PDF, parcelas). Puro: roda no cliente.
 */
import { z } from "zod";
import { lerDinheiro } from "@/lib/projetos/terminal-regras";

export const METODOS = ["PIX", "BOLETO", "TRANSFERENCIA", "CARTAO", "DEBITO", "DINHEIRO"] as const;
export type Metodo = (typeof METODOS)[number];
export const ROTULO_METODO: Record<Metodo, string> = { PIX: "Pix", BOLETO: "boleto bancário", TRANSFERENCIA: "transferência bancária", CARTAO: "cartão de crédito", DEBITO: "cartão de débito", DINHEIRO: "dinheiro" };

export type Artefato = { titulo: string; itens: string[]; semanas: string; valor: string };
/** `data` "AAAA-MM-DD" ou "" (vence num marco: `marco`, ex.: "na assinatura"). */
export type ParcelaContrato = { valor: string; marco: string; data: string };

export type DadosContrato = {
  contratante: {
    razaoSocial: string;
    formaJuridica: string;
    cnpj: string;
    endereco: string;
    cep: string;
    cidade: string;
    uf: string;
    repNome: string;
    repNacionalidade: string;
    repEstadoCivil: string;
    repCargo: string;
    repCpf: string;
    repRg: string;
  };
  /** Representante da IJ: quem ocupa a Presidência (nome do organograma; o resto, à mão). */
  contratada: { repNome: string; repNacionalidade: string; repEstadoCivil: string; repCpf: string; repRg: string; repResidencia: string };
  objeto: string;
  artefatos: Artefato[];
  prazoSemanas: string;
  pagamento: { valorTotal: string; parcelas: ParcelaContrato[]; metodo: Metodo };
  multaAtrasoPct: string;
  jurosPct: string;
  suspendeDias: string;
  rodadasAjuste: string;
  diasValidacao: string;
  multaRescisoriaPct: string;
  suporteMeses: string;
  usoImagem: boolean;
  /** Padrão: quem ocupa a Gerência de Contratos. */
  testemunha: { nome: string; cpf: string; rg: string };
  local: string;
  data: string;
};

const s = (max = 300) => z.string().max(max);

export const dadosContratoSchema = z
  .object({
    contratante: z.object({
      razaoSocial: s(),
      formaJuridica: s(),
      cnpj: s(30),
      endereco: s(),
      cep: s(15),
      cidade: s(120),
      uf: s(4),
      repNome: s(),
      repNacionalidade: s(80),
      repEstadoCivil: s(80),
      repCargo: s(120),
      repCpf: s(20),
      repRg: s(30),
    }),
    contratada: z.object({ repNome: s(), repNacionalidade: s(80), repEstadoCivil: s(80), repCpf: s(20), repRg: s(30), repResidencia: s() }),
    objeto: s(3000),
    artefatos: z.array(z.object({ titulo: s(200), itens: z.array(s(500)).max(30), semanas: s(4), valor: s(30) })).max(30),
    prazoSemanas: s(4),
    pagamento: z.object({ valorTotal: s(30), parcelas: z.array(z.object({ valor: s(30), marco: s(200), data: s(10) })).max(36), metodo: z.enum(METODOS) }),
    multaAtrasoPct: s(6),
    jurosPct: s(6),
    suspendeDias: s(4),
    rodadasAjuste: s(4),
    diasValidacao: s(4),
    multaRescisoriaPct: s(6),
    suporteMeses: s(4),
    usoImagem: z.boolean(),
    testemunha: z.object({ nome: s(), cpf: s(20), rg: s(30) }),
    local: s(120),
    data: s(10),
  })
  .strict();

const C0 = { razaoSocial: "", formaJuridica: "", cnpj: "", endereco: "", cep: "", cidade: "", uf: "", repNome: "", repNacionalidade: "", repEstadoCivil: "", repCargo: "", repCpf: "", repRg: "" };

/** Os valores do modelo (multa 2%, juros 1%, 30 dias, 4 rodadas, 5 dias úteis, 10%, 3 meses). */
export const DADOS_VAZIOS: DadosContrato = {
  contratante: C0,
  contratada: { repNome: "", repNacionalidade: "brasileiro(a)", repEstadoCivil: "", repCpf: "", repRg: "", repResidencia: "" },
  objeto: "",
  artefatos: [],
  prazoSemanas: "",
  pagamento: { valorTotal: "", parcelas: [], metodo: "PIX" },
  multaAtrasoPct: "2",
  jurosPct: "1",
  suspendeDias: "30",
  rodadasAjuste: "4",
  diasValidacao: "5",
  multaRescisoriaPct: "10",
  suporteMeses: "3",
  usoImagem: true,
  testemunha: { nome: "", cpf: "", rg: "" },
  local: "São Paulo",
  data: "",
};

/** JSON gravado → dados completos (linha antiga ou estranha cai nos padrões, campo a campo). */
export function lerDados(json: unknown): DadosContrato {
  const o = (json && typeof json === "object" ? json : {}) as Partial<DadosContrato>;
  const base = { ...DADOS_VAZIOS, ...o, contratante: { ...C0, ...o.contratante }, contratada: { ...DADOS_VAZIOS.contratada, ...o.contratada }, pagamento: { ...DADOS_VAZIOS.pagamento, ...o.pagamento }, testemunha: { ...DADOS_VAZIOS.testemunha, ...o.testemunha } };
  const p = dadosContratoSchema.safeParse(base);
  return p.success ? p.data : DADOS_VAZIOS;
}

// ---------------------------------------------------------------- leitura dos números

/** "24.300,00" → 24300 (null = vazio ou inválido). */
export function reais(t: string): number | null {
  const v = lerDinheiro(t);
  return v.ok && v.valor !== null ? Number(v.valor) : null;
}

/** "10" → 10 (inteiro ≥ 0; null = vazio ou inválido). */
export function inteiro(t: string): number | null {
  return /^\d{1,4}$/.test(t.trim()) ? Number(t.trim()) : null;
}

/** "2" ou "2,5" → 2.5. */
export function percentual(t: string): number | null {
  const m = /^(\d{1,3})(?:[,.](\d{1,2}))?$/.exec(t.trim());
  return m ? Number(`${m[1]}.${m[2] ?? "0"}`) : null;
}

const digitos = (t: string) => t.replace(/\D/g, "");

/** CNPJ com dígitos verificadores válidos (aceita com ou sem pontuação). */
export function cnpjValido(t: string): boolean {
  const d = digitos(t);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, p, i) => acc + p * Number(d[i]), 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}

export function cpfValido(t: string): boolean {
  const d = digitos(t);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export const formatarCnpj = (t: string) => (digitos(t).length === 14 ? digitos(t).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : t);
export const formatarCpf = (t: string) => (digitos(t).length === 11 ? digitos(t).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4") : t);

// ---------------------------------------------------------------- checklist "Para ir à assinatura"

export type ItemChecklist = { chave: string; texto: string; ok: boolean; detalhe?: string };

const BRL = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const brl = (n: number) => `R$ ${BRL.format(n)}`;

/** Campos obrigatórios que faltam (rótulos para a tela). */
export function faltando(d: DadosContrato): string[] {
  const c = d.contratante;
  const pares: [string, string][] = [
    ["razão social", c.razaoSocial],
    ["forma jurídica", c.formaJuridica],
    ["endereço", c.endereco],
    ["CEP", c.cep],
    ["cidade", c.cidade],
    ["UF", c.uf],
    ["nome do representante", c.repNome],
    ["nacionalidade do representante", c.repNacionalidade],
    ["estado civil do representante", c.repEstadoCivil],
    ["cargo do representante", c.repCargo],
    ["RG do representante", c.repRg],
    ["representante da IJ", d.contratada.repNome],
    ["CPF do representante da IJ", d.contratada.repCpf],
    ["RG do representante da IJ", d.contratada.repRg],
    ["objeto (cláusula 1ª)", d.objeto],
    ["testemunha", d.testemunha.nome],
    ["data de assinatura", d.data],
  ];
  return pares.filter(([, v]) => !v.trim()).map(([k]) => k);
}

/** Os bloqueios de "Pedir revisão". Todos ok = pode pedir. */
export function checklist(d: DadosContrato): ItemChecklist[] {
  const total = reais(d.pagamento.valorTotal);
  const parcelas = d.pagamento.parcelas.map((p) => reais(p.valor));
  const somaParcelas = parcelas.reduce<number>((a, v) => a + (v ?? 0), 0);
  const parcelasOk = total !== null && total > 0 && parcelas.length > 0 && parcelas.every((v) => v !== null && v > 0) && Math.abs(somaParcelas - total) < 0.005 && d.pagamento.parcelas.every((p) => p.marco.trim() || p.data);
  const prazo = inteiro(d.prazoSemanas);
  const semanas = d.artefatos.map((a) => inteiro(a.semanas));
  const somaSemanas = semanas.reduce<number>((a, v) => a + (v ?? 0), 0);
  const semanasOk = prazo !== null && prazo > 0 && d.artefatos.length > 0 && semanas.every((v) => v !== null && v > 0) && somaSemanas === prazo;
  const artefatosOk = d.artefatos.length > 0 && d.artefatos.every((a) => a.titulo.trim());
  const falta = faltando(d);
  const numeros = [d.multaAtrasoPct, d.jurosPct, d.multaRescisoriaPct].every((t) => percentual(t) !== null) && [d.suspendeDias, d.rodadasAjuste, d.diasValidacao, d.suporteMeses].every((t) => inteiro(t) !== null);
  return [
    { chave: "parcelas", texto: "Soma das parcelas = valor total", ok: parcelasOk, detalhe: total === null ? "sem valor" : `${brl(somaParcelas)} de ${brl(total)}` },
    { chave: "semanas", texto: "Semanas dos artefatos = prazo", ok: semanasOk, detalhe: `${somaSemanas} de ${prazo ?? "?"}` },
    { chave: "artefatos", texto: "Artefatos com título", ok: artefatosOk, detalhe: String(d.artefatos.length) },
    { chave: "cnpj", texto: "CNPJ da contratante válido", ok: cnpjValido(d.contratante.cnpj) },
    { chave: "cpf", texto: "CPF do representante válido", ok: cpfValido(d.contratante.repCpf) },
    { chave: "cpfTestemunha", texto: "CPF da testemunha válido", ok: cpfValido(d.testemunha.cpf) },
    { chave: "numeros", texto: "Multa, juros e prazos preenchidos", ok: numeros },
    { chave: "campos", texto: "Campos obrigatórios", ok: falta.length === 0, detalhe: falta.length ? `faltam ${falta.length}` : undefined },
  ];
}

export const prontoParaRevisao = (d: DadosContrato) => checklist(d).every((i) => i.ok);
