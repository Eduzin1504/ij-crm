import { describe, expect, it } from "vitest";
import { clausulas, localEData, romano, textoDasPartes } from "./clausulas";
import { sanitizarHtml } from "./docx";
import { checklist, cnpjValido, cpfValido, DADOS_VAZIOS, lerDados, prontoParaRevisao, type DadosContrato } from "./estruturado";
import { dadosIniciais } from "./prefill";

const completo: DadosContrato = {
  ...DADOS_VAZIOS,
  contratante: { razaoSocial: "Rateio Tecnologia Ltda.", formaJuridica: "sociedade empresária limitada", cnpj: "11.222.333/0001-81", endereco: "Rua Exemplo, 100", cep: "01000-000", cidade: "São Paulo", uf: "SP", repNome: "Mariana Exemplo", repNacionalidade: "brasileira", repEstadoCivil: "solteira", repCargo: "sócia-diretora", repCpf: "529.982.247-25", repRg: "12.345.678-9" },
  contratada: { repNome: "Fulano", repNacionalidade: "brasileiro", repEstadoCivil: "solteiro", repCpf: "111.444.777-35", repRg: "1", repResidencia: "" },
  objeto: "o desenvolvimento de uma plataforma web",
  artefatos: [
    { titulo: "Estudo", itens: ["Escopo"], semanas: "2", valor: "" },
    { titulo: "Entrega", itens: [], semanas: "3", valor: "" },
  ],
  prazoSemanas: "5",
  pagamento: { valorTotal: "24.300,00", parcelas: [{ valor: "9.720,00", marco: "na assinatura", data: "" }, { valor: "14.580,00", marco: "na entrega final", data: "" }], metodo: "PIX" },
  testemunha: { nome: "Sophia", cpf: "111.444.777-35", rg: "1" },
  data: "2026-12-10",
};

describe("documentos", () => {
  it("CNPJ e CPF com dígito verificador", () => {
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11.222.333/0001-82")).toBe(false);
    expect(cnpjValido("00000000000000")).toBe(false);
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("529.982.247-24")).toBe(false);
  });
});

describe("checklist", () => {
  it("contrato completo passa", () => {
    expect(checklist(completo).filter((i) => !i.ok)).toEqual([]);
    expect(prontoParaRevisao(completo)).toBe(true);
  });
  it("parcelas que não somam o total bloqueiam", () => {
    const d = { ...completo, pagamento: { ...completo.pagamento, valorTotal: "24.000,00" } };
    expect(checklist(d).find((i) => i.chave === "parcelas")?.ok).toBe(false);
  });
  it("semanas que não somam o prazo bloqueiam", () => {
    const d = { ...completo, prazoSemanas: "10" };
    const item = checklist(d).find((i) => i.chave === "semanas");
    expect(item?.ok).toBe(false);
    expect(item?.detalhe).toBe("5 de 10");
  });
  it("vazio não passa", () => expect(prontoParaRevisao(DADOS_VAZIOS)).toBe(false));
  it("lerDados completa linha antiga", () => {
    const d = lerDados({ objeto: "x", contratante: { razaoSocial: "A" } });
    expect(d.objeto).toBe("x");
    expect(d.contratante.razaoSocial).toBe("A");
    expect(d.multaAtrasoPct).toBe("2");
  });
});

describe("cláusulas", () => {
  it("valor por extenso, prazo e parcelas", () => {
    const t = clausulas(completo).map((b) => (b.tipo === "secao" ? b.texto : textoDasPartes(b.partes))).join("\n");
    expect(t).toContain("R$ 24.300,00 (vinte e quatro mil e trezentos reais), em 2 (duas) parcelas, via Pix");
    expect(t).toContain("R$ 9.720,00 (nove mil, setecentos e vinte reais) na assinatura;");
    expect(t).toContain("é de 5 (cinco) semanas corridas");
    expect(t).toContain("II – Entrega (3 semanas).");
    expect(t).toContain("2% (dois por cento)");
    expect(localEData(completo)).toBe("São Paulo, 10 de dezembro de 2026");
  });
  it("campo vazio sai com o marcador do modelo", () => {
    const t = clausulas(DADOS_VAZIOS).map((b) => (b.tipo === "secao" ? "" : textoDasPartes(b.partes))).join("\n");
    expect(t).toContain("XX.XXX.XXX/XXXX-XX");
  });
  it("romano", () => expect([1, 4, 9, 14].map(romano)).toEqual(["I", "IV", "IX", "XIV"]));
});

describe("prefill", () => {
  it("da proposta e do card", () => {
    const d = dadosIniciais({
      titulo: "Rateio",
      empresa: { nome: "Rateio Ltda.", cnpj: "11222333000181", cidade: "São Paulo", estado: "SP" },
      contato: { nome: "Mariana", cargo: "CEO" },
      cidade: null,
      estado: null,
      valorFechado: "24300.00",
      proposta: { valor: "24300.00", prazoDias: 70, escopoResumo: "plataforma", entregas: [{ titulo: "A", dia: null, duracao: "2 semanas", valor: null }, { titulo: "B", dia: null, duracao: "8 semanas", valor: null }] },
      presidente: "Presidente",
      gerenteContratos: "Gerente",
    });
    expect(d.contratante.cnpj).toBe("11.222.333/0001-81");
    expect(d.artefatos.map((a) => a.semanas)).toEqual(["2", "8"]);
    expect(d.prazoSemanas).toBe("10");
    expect(d.pagamento.valorTotal).toBe("24.300,00");
    expect(d.pagamento.parcelas).toEqual([{ valor: "24.300,00", marco: "na assinatura do contrato", data: "" }]);
    expect(d.contratada.repNome).toBe("Presidente");
    expect(d.testemunha.nome).toBe("Gerente");
  });
});

describe("sanitizarHtml", () => {
  it("só a lista fechada, sem atributos", () => {
    expect(sanitizarHtml('<p onclick="x()">Oi <a href="javascript:alert(1)">link</a></p><script>alert(1)</script>')).toBe("<p>Oi link</p>alert(1)");
    expect(sanitizarHtml('<img src="data:image/png;base64,AAAA" onerror="x">')).toBe('<img src="data:image/png;base64,AAAA">');
    expect(sanitizarHtml('<img src="https://x/y.png">')).toBe("");
    expect(sanitizarHtml('<td colspan="2" style="x">a</td>')).toBe('<td colspan="2">a</td>');
    expect(sanitizarHtml("a > b <p>")).toBe("a &gt; b <p>");
  });
});
