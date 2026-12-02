import { describe, expect, it } from "vitest";
import { numeroPorExtenso, porExtenso } from "./por-extenso";

describe("porExtenso", () => {
  it.each([
    [0, "zero reais"],
    [1, "um real"],
    [2, "dois reais"],
    [100, "cem reais"],
    [101, "cento e um reais"],
    [1000, "mil reais"],
    [1001, "mil e um reais"],
    [24300, "vinte e quatro mil e trezentos reais"],
    [18940, "dezoito mil, novecentos e quarenta reais"],
    [9720, "nove mil, setecentos e vinte reais"],
    [14580, "catorze mil, quinhentos e oitenta reais"],
    [200000, "duzentos mil reais"],
    [1000000, "um milhão de reais"],
    [2500000, "dois milhões e quinhentos mil reais"],
    [1234567, "um milhão, duzentos e trinta e quatro mil, quinhentos e sessenta e sete reais"],
    [0.5, "cinquenta centavos"],
    [0.01, "um centavo"],
    [1.5, "um real e cinquenta centavos"],
    [12500.99, "doze mil e quinhentos reais e noventa e nove centavos"],
  ])("%s → %s", (n, t) => expect(porExtenso(n)).toBe(t));

  it("recusa negativo", () => expect(() => porExtenso(-1)).toThrow());
});

describe("numeroPorExtenso", () => {
  it("masculino e feminino", () => {
    expect(numeroPorExtenso(10)).toBe("dez");
    expect(numeroPorExtenso(2, true)).toBe("duas");
    expect(numeroPorExtenso(1, true)).toBe("uma");
    expect(numeroPorExtenso(21, true)).toBe("vinte e uma");
    expect(numeroPorExtenso(200, true)).toBe("duzentas");
    expect(numeroPorExtenso(3)).toBe("três");
  });
});
