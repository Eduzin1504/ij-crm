// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  dividir,
  encargosAtraso,
  fluxoMensal,
  folego,
  gastoRecorrenteMensal,
  lerValor,
  liquido,
  ocorrencias,
  paraCentavos,
  previstos,
  projetarSaldo,
  saidasPorCategoria,
  saldoEm,
  simular,
  situacaoParcela,
  type LancamentoCalc,
  type ParcelaCalc,
  type RecorrenciaCalc,
} from "./financeiro";

const L = (dia: string, valor: number, categoria = "x", extra: Partial<LancamentoCalc> = {}): LancamentoCalc => ({ dia, valor, categoria, realizado: true, estorno: false, ...extra });
const R = (x: Partial<RecorrenciaCalc>): RecorrenciaCalc => ({ id: "r", nome: "Contador", valor: 45000, frequencia: "MENSAL", dia: 25, mes: null, inicio: "2026-01-01", fim: null, ativo: true, categoria: "Contabilidade", metodo: "BOLETO", ...x });

describe("caixa", () => {
  const cfg = { saldoInicial: 1_000_000, saldoInicialEm: "2026-07-01" };
  const lancs = [L("2026-06-30", 99999), L("2026-07-05", 620000, "Receita"), L("2026-07-10", -45000, "Contabilidade"), L("2026-08-01", -12000, "Brindes"), L("2026-08-03", 12000, "Brindes", { estorno: true }), L("2026-08-04", 5000, "x", { realizado: false })];

  it("saldo ignora o que é anterior ao saldo inicial e os não realizados", () => {
    expect(saldoEm(cfg, lancs, "2026-07-31")).toBe(1_000_000 + 620000 - 45000);
    expect(saldoEm(cfg, lancs, "2026-12-31")).toBe(1_000_000 + 620000 - 45000);
  });

  it("estorno corrige o lado do original", () => {
    expect(fluxoMensal(lancs, ["2026-07", "2026-08"])).toEqual([
      { mes: "2026-07", entradas: 620000, saidas: 45000 },
      { mes: "2026-08", entradas: 0, saidas: 0 },
    ]);
    expect(saidasPorCategoria(lancs, "2026-07-01", "2026-08-31")).toEqual([{ categoria: "Contabilidade", total: 45000 }]);
  });

  it("centavos sem drift", () => {
    expect(paraCentavos("0.29")).toBe(29);
    expect(paraCentavos("12345678.91")).toBe(1234567891);
    const muitos = Array.from({ length: 1000 }, () => paraCentavos("0.1"));
    expect(muitos.reduce((a, b) => a + b, 0)).toBe(10000);
  });
});

describe("recorrências e previstos", () => {
  it("expande mensal (dia 31 vira o último dia), trimestral e anual", () => {
    expect(ocorrencias(R({ dia: 31 }), "2027-01-01", "2027-03-31")).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(ocorrencias(R({ frequencia: "TRIMESTRAL", mes: 2, dia: 10 }), "2027-01-01", "2027-12-31")).toEqual(["2027-02-10", "2027-05-10", "2027-08-10", "2027-11-10"]);
    expect(ocorrencias(R({ frequencia: "ANUAL", mes: 11, dia: 18 }), "2026-12-01", "2027-12-31")).toEqual(["2027-11-18"]);
    expect(ocorrencias(R({ fim: "2027-01-31" }), "2027-01-01", "2027-03-31")).toEqual(["2027-01-25"]);
    expect(ocorrencias(R({ ativo: false }), "2027-01-01", "2027-03-31")).toEqual([]);
  });

  it("gasto mensal e fôlego", () => {
    const m = gastoRecorrenteMensal([R({ valor: 45000 }), R({ frequencia: "ANUAL", valor: 30000 }), R({ frequencia: "TRIMESTRAL", valor: 30000 })]);
    expect(m).toBe(45000 + 2500 + 10000);
    expect(folego(575000, m)).toBe(10);
    expect(folego(1, 0)).toBeNull();
  });

  it("previstos: parcelas não pagas (atrasada entra hoje) e recorrências ainda não lançadas", () => {
    const parc: ParcelaCalc[] = [
      { id: "p1", projetoId: "t", projeto: "Trop", numero: 3, de: 3, valor: 620000, vencimento: "2026-12-04", marco: null, metodo: "PIX", pagoEm: null },
      { id: "p0", projetoId: "t", projeto: "Trop", numero: 2, de: 3, valor: 620000, vencimento: "2026-11-04", marco: null, metodo: "PIX", pagoEm: null },
      { id: "p2", projetoId: "t", projeto: "Trop", numero: 1, de: 3, valor: 620000, vencimento: "2026-10-04", marco: null, metodo: "PIX", pagoEm: "2026-10-04" },
      { id: "p3", projetoId: "r", projeto: "Rateio", numero: 1, de: 2, valor: 972000, vencimento: null, marco: "assinatura", metodo: "PIX", pagoEm: null },
    ];
    const p = previstos(parc, [R({})], "2026-12-01", "2027-01-31", new Set(["r|2026-12"]));
    expect(p.map((x) => [x.dia, x.valor, x.atrasada])).toEqual([
      ["2026-12-01", 620000, true],
      ["2026-12-04", 620000, false],
      ["2027-01-25", -45000, false],
    ]);
    expect(projetarSaldo(100, p, ["2026-12", "2027-01"])).toEqual([100 + 1240000, 100 + 1240000 - 45000]);
  });

  it("situação e encargos de atraso", () => {
    expect(situacaoParcela({ pagoEm: "2026-11-06", vencimento: "2026-11-04", marco: null }, "2026-12-01").texto).toBe("paga 06/11 · 2 dias depois");
    expect(situacaoParcela({ pagoEm: null, vencimento: "2026-12-04", marco: null }, "2026-12-01")).toEqual({ tom: "warn", texto: "vence em 3 dias" });
    expect(situacaoParcela({ pagoEm: null, vencimento: "2026-11-30", marco: null }, "2026-12-01").tom).toBe("danger");
    expect(encargosAtraso(620000, 4)).toEqual({ multa: 12400, juros: 6200, total: 638600 });
    expect(encargosAtraso(620000, 31).juros).toBe(12400);
  });
});

describe("simulador", () => {
  const p = { impostoPct: 6, taxaBoleto: 350, taxaCartaoPct: 3.9 };

  it("divide em centavos exatos", () => {
    const d = dividir(100001, "3x");
    expect(d.map((x) => x.valor)).toEqual([33333, 33333, 33335]);
    expect(dividir(2430000, "40_60").map((x) => [x.mes, x.valor])).toEqual([
      [0, 972000],
      [4, 1458000],
    ]);
  });

  it("líquido por método", () => {
    expect(liquido(100000, "PIX", p)).toBe(94000);
    expect(liquido(100000, "BOLETO", p)).toBe(93650);
    expect(liquido(100000, "CARTAO", p)).toBe(90100);
  });

  it("cenários: certo, esperado pela chance, forçados e otimista", () => {
    const certos = [-10000, -10000, -10000];
    const r = simular(50000, certos, [
      { id: "a", orcamento: 100000, chance: 50, modo: "auto", mesFecha: 0, plano: "a_vista", metodo: "PIX" },
      { id: "b", orcamento: 100000, chance: 10, modo: "sim", mesFecha: 1, plano: "a_vista", metodo: "PIX" },
      { id: "c", orcamento: 100000, chance: 90, modo: "nao", mesFecha: 0, plano: "a_vista", metodo: "PIX" },
      { id: "d", orcamento: 100000, chance: 100, modo: "auto", mesFecha: 2, plano: "50_50", metodo: "PIX" },
    ], p);
    expect(r.certo).toEqual([40000, 30000, 20000]);
    expect(r.esperado).toEqual([40000 + 47000, 30000 + 47000 + 94000, 20000 + 47000 + 94000 + 47000]);
    expect(r.otimista).toEqual([40000 + 94000, 30000 + 94000 * 2, 20000 + 94000 * 2 + 47000]);
    expect(r.porLead).toEqual({ a: 47000, b: 94000, c: 0, d: 94000 });
    expect(r.entraEsperado).toBe(47000 + 94000 + 47000);
    expect(r.negativoEm).toBeNull();
    expect(simular(5000, certos, [], p).negativoEm).toBe(0);
  });
});

describe("lerValor", () => {
  it("entende o jeito brasileiro de escrever dinheiro", () => {
    expect(lerValor("−1.234,56")).toBe(-123456);
    expect(lerValor("R$ 450")).toBe(45000);
    expect(lerValor("-450.5")).toBe(-45050);
    expect(lerValor("6.200")).toBe(620000);
    expect(lerValor("abc")).toBeNull();
  });
});
