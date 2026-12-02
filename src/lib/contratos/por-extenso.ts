/**
 * Números por extenso em pt-BR, para as cláusulas do contrato ("R$ 24.300,00 (vinte e quatro mil
 * e trezentos reais)", "10 (dez) semanas", "2 (duas) parcelas"). Puro. Até 999 bilhões.
 */

const UNIDADES = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "catorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function feminizar(t: string): string {
  return t.replace(/\bum\b/g, "uma").replace(/\bdois\b/g, "duas").replace(/entos\b/g, "entas");
}

/** 1–999. */
function ate999(n: number): string {
  if (n === 100) return "cem";
  const c = Math.floor(n / 100);
  const r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CENTENAS[c]);
  if (r) partes.push(r < 20 ? UNIDADES[r] : DEZENAS[Math.floor(r / 10)] + (r % 10 ? ` e ${UNIDADES[r % 10]}` : ""));
  return partes.join(" e ");
}

const ESCALAS: [number, string, string][] = [
  [1e9, "bilhão", "bilhões"],
  [1e6, "milhão", "milhões"],
  [1e3, "mil", "mil"],
];

/** Inteiro ≥ 0 por extenso. `feminino`: "uma", "duas", "duzentas" (parcelas, semanas não). */
export function numeroPorExtenso(n: number, feminino = false): string {
  if (!Number.isInteger(n) || n < 0 || n >= 1e12) throw new RangeError(`fora do intervalo: ${n}`);
  if (n === 0) return "zero";
  const grupos: { valor: number; texto: string }[] = [];
  let resto = n;
  for (const [base, um, varios] of ESCALAS) {
    const q = Math.floor(resto / base);
    resto %= base;
    if (!q) continue;
    // "mil", não "um mil"; o resto ("dois mil") como sempre.
    const nome = base === 1e3 ? (q === 1 ? "mil" : `${feminino ? feminizar(ate999(q)) : ate999(q)} mil`) : `${ate999(q)} ${q === 1 ? um : varios}`;
    grupos.push({ valor: q * base, texto: nome });
  }
  if (resto) grupos.push({ valor: resto, texto: feminino ? feminizar(ate999(resto)) : ate999(resto) });
  // Liga o último grupo com "e" quando ele é < 100 ou centena redonda ("mil e trezentos"); senão, vírgula.
  return grupos
    .map((g, i) => {
      if (i === 0) return g.texto;
      const ultimo = i === grupos.length - 1;
      return (ultimo && (g.valor < 100 || g.valor % 100 === 0) ? " e " : ", ") + g.texto;
    })
    .join("");
}

/** Reais por extenso: 24300 → "vinte e quatro mil e trezentos reais"; 1.5 → "um real e cinquenta centavos". */
export function porExtenso(reais: number): string {
  if (!Number.isFinite(reais) || reais < 0) throw new RangeError(`valor inválido: ${reais}`);
  const centavosTotais = Math.round(reais * 100);
  const inteiro = Math.floor(centavosTotais / 100);
  const centavos = centavosTotais % 100;
  const partes: string[] = [];
  if (inteiro > 0 || centavos === 0) {
    const t = numeroPorExtenso(inteiro);
    // "um milhão de reais", "dois bilhões de reais".
    const de = inteiro > 0 && inteiro % 1e6 === 0 ? " de" : "";
    partes.push(`${t}${de} ${inteiro === 1 ? "real" : "reais"}`);
  }
  if (centavos > 0) partes.push(`${numeroPorExtenso(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`);
  return partes.join(" e ");
}
