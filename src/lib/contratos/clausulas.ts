/**
 * O texto do contrato no modelo oficial da IJ (template_contrato.pdf, cláusulas I–XII), com os
 * campos variáveis marcados. Uma fonte só para a folha na tela (campo preenchido sublinhado, vazio
 * em amarelo) e para o PDF (vazio sai com o marcador do modelo, "XX.XXX…"). Puro.
 */
import { brl, formatarCnpj, formatarCpf, inteiro, percentual, reais, ROTULO_METODO, type DadosContrato } from "./estruturado";
import { numeroPorExtenso, porExtenso } from "./por-extenso";

/** Texto fixo, negrito (rótulo "CLÁUSULA 1ª.") ou campo (`v` null = vazio, sai `ph`). */
export type Parte = string | { b: string } | { v: string | null; ph: string };
export type BlocoContrato = { tipo: "secao"; texto: string } | { tipo: "p"; partes: Parte[] } | { tipo: "item"; marcador: string; partes: Parte[]; nivel?: number };

/** Dados fixos da IJ (CONTRATADA). */
export const IJ = {
  nome: "Inteli Júnior",
  cnpj: "48.820.726/0001-05",
  sede: "Av. Prof. Almeida Prado, 532, prédio 5 - Butantã, CEP 05508-070, São Paulo",
  email: "inteli.jr@inteli.edu.br",
  enderecoCapa: "Av. Prof. Almeida Prado, 532, prédio 5 - Butantã, CEP 05508-070, São Paulo - SP",
} as const;

export const TITULO_CONTRATO = "Contrato de Prestação de Serviços";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12-10" → "10 de dezembro de 2026". */
export function diaPorExtenso(dia: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  return m ? `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}` : null;
}

export function romano(n: number): string {
  const t: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let r = "";
  for (const [v, s] of t) {
    while (n >= v) {
      r += s;
      n -= v;
    }
  }
  return r;
}

const campo = (v: string | null | undefined, ph: string): Parte => ({ v: v?.trim() ? v.trim() : null, ph });
const b = (t: string): Parte => ({ b: t });

/** "R$ 24.300,00 (vinte e quatro mil e trezentos reais)" ou null. */
export function valorComExtenso(t: string): string | null {
  const n = reais(t);
  return n === null ? null : `${brl(n)} (${porExtenso(n)})`;
}

/** "10 (dez)"; `feminino` para "2 (duas)". */
function numExt(t: string, feminino = false): string | null {
  const n = inteiro(t);
  return n === null ? null : `${n} (${numeroPorExtenso(n, feminino)})`;
}

function pctExt(t: string): string | null {
  const n = percentual(t);
  if (n === null) return null;
  const txt = Number.isInteger(n) ? numeroPorExtenso(n) : `${numeroPorExtenso(Math.trunc(n))} vírgula ${numeroPorExtenso(Math.round((n % 1) * 100))}`;
  return `${String(n).replace(".", ",")}% (${txt} por cento)`;
}

function quandoParcela(p: { marco: string; data: string }): string | null {
  const dia = diaPorExtenso(p.data);
  return dia ? `com vencimento em ${dia}` : p.marco.trim() || null;
}

export function clausulas(d: DadosContrato): BlocoContrato[] {
  const c = d.contratante;
  const r = d.contratada;
  const out: BlocoContrato[] = [];
  const secao = (texto: string) => out.push({ tipo: "secao", texto });
  const p = (...partes: Parte[]) => out.push({ tipo: "p", partes });

  secao("I. Das Partes");
  p(
    b("CONTRATADA:"),
    ` Pelo presente instrumento particular, ${IJ.nome}, empresa júnior, inscrita no CNPJ ${IJ.cnpj}, com sede na ${IJ.sede}, representada por `,
    campo(r.repNome, "Nome do Presidente"),
    ", ",
    campo(r.repNacionalidade, "nacionalidade"),
    ", ",
    campo(r.repEstadoCivil, "estado civil"),
    ", estudante, portador do CPF nº ",
    campo(r.repCpf && formatarCpf(r.repCpf), "XXX.XXX.XXX-XX"),
    " e da Carteira de Identidade nº ",
    campo(r.repRg, "XX.XXX.XXX-X"),
    ...(r.repResidencia.trim() ? [", residente e domiciliado em ", campo(r.repResidencia, "")] : []),
    ", celebra o presente contrato como CONTRATADA.",
  );
  p(
    b("CONTRATANTE:"),
    " De outro lado, ",
    campo(c.razaoSocial, "NOME DA EMPRESA"),
    ", constituída sob a forma de ",
    campo(c.formaJuridica, "Nome da Categoria de Classificação Empresarial"),
    ", inscrita no CNPJ sob o nº ",
    campo(c.cnpj && formatarCnpj(c.cnpj), "XX.XXX.XXX/XXXX-XX"),
    ", com sede na ",
    campo(c.endereco, "Endereço com Número"),
    ", CEP ",
    campo(c.cep, "XXXXX-XXX"),
    ", ",
    campo(c.cidade && c.uf ? `${c.cidade} - ${c.uf}` : c.cidade, "Cidade - Estado"),
    ", neste ato representada por ",
    campo(c.repNome, "Nome Completo"),
    ", ",
    campo(c.repNacionalidade, "nacionalidade"),
    ", ",
    campo(c.repEstadoCivil, "estado civil"),
    ", ",
    campo(c.repCargo, "cargo"),
    ", portador do CPF nº ",
    campo(c.repCpf && formatarCpf(c.repCpf), "XXX.XXX.XXX-XX"),
    " e da Carteira de Identidade nº ",
    campo(c.repRg, "XX.XXX.XXX-XX"),
    ", celebra o presente contrato como CONTRATANTE.",
  );

  secao("II. Do Objeto do Contrato");
  p(b("CLÁUSULA 1ª."), " Constitui objeto do presente contrato ", campo(d.objeto.replace(/[.\s]+$/, ""), "descrição do objeto"), " pela CONTRATADA à CONTRATANTE.");
  p(b("CLÁUSULA 2ª."), ' Para os fins deste contrato, um "Artefato" representa um marco de entrega tangível e verificável, apresentado pela CONTRATADA à CONTRATANTE para fins de alinhamento e validação do progresso do projeto.');
  p(b("CLÁUSULA 3ª."), " Os serviços, acertados neste instrumento, serão divididos nos seguintes Artefatos, que deverão seguir a respectiva ordem.");
  if (d.artefatos.length === 0) p(campo(null, "I – Artefato 1: título do artefato"));
  d.artefatos.forEach((a, i) => {
    p(`${romano(i + 1)} – Artefato ${i + 1}: `, campo(a.titulo, "título do artefato"));
    for (const item of a.itens.filter((x) => x.trim())) out.push({ tipo: "item", marcador: "•", partes: [campo(item, "")] });
  });

  secao("III. Das Obrigações da Contratante");
  p(b("CLÁUSULA 4ª."), " A CONTRATANTE deverá fornecer à CONTRATADA todas as informações necessárias à realização dos serviços, devendo especificar os detalhes necessários à perfeita consecução dos mesmos.");
  p(b("PARÁGRAFO ÚNICO."), ` Todas as informações devem ser enviadas ao e-mail ${IJ.email}.`);
  p(b("CLÁUSULA 5ª."), " A CONTRATANTE se obriga a apresentar à CONTRATADA, quando solicitado, todos os documentos necessários ao bom e fiel cumprimento do presente contrato. O atraso no envio de materiais essenciais por parte da CONTRATANTE, quando solicitados, acarretará a extensão automática do prazo final do projeto, sendo de acordo mútuo como será o novo cronograma.");
  p(b("PARÁGRAFO ÚNICO."), ` São documentos necessários aqueles solicitados após a assinatura do presente contrato, desde que motivadamente relacionados à execução do serviço. Todos os documentos devem ser enviados ao e-mail ${IJ.email}.`);
  p(b("CLÁUSULA 6ª."), " A CONTRATANTE deverá efetuar o devido pagamento à CONTRATADA, em conformidade com a Cláusula 9ª do presente instrumento.");

  secao("IV. Das Obrigações da Contratada");
  p(b("CLÁUSULA 7ª."), " A CONTRATADA se obriga a realizar todos os atos relacionados aos serviços na Cláusula 3ª do presente instrumento no prazo estabelecido. Caso haja extensão do prazo, é responsabilidade da CONTRATADA informar à CONTRATANTE sobre as alterações.");
  p(b("PARÁGRAFO 1º."), " A CONTRATADA se obriga a utilizar técnicas condizentes com os serviços a serem prestados, efetuando todos os esforços para a sua consecução.");
  p(b("PARÁGRAFO 2º."), " A CONTRATADA empregará parte de seu corpo técnico para a realização de pesquisa e desenvolvimento na área assessorada, bem como para a solução e prevenção de eventuais problemas, nomeando um responsável para a administração das atividades.");

  secao("V. Do Prazo");
  p(b("CLÁUSULA 8ª."), " O prazo total para a conclusão dos serviços é de ", campo(numExt(d.prazoSemanas, true), "X (extenso)"), " semanas corridas, tendo como marco inicial para sua contagem o primeiro dia útil subsequente à data de assinatura deste instrumento por ambas as partes, bem como o pagamento da primeira parcela, de acordo com as considerações da Cláusula 9ª.");
  p(b("PARÁGRAFO 3º."), " A execução ocorrerá de forma sequencial, de modo que o avanço para um artefato somente será iniciado após a validação formal do artefato anterior pela CONTRATANTE. Os serviços serão divididos nos seguintes artefatos, com os respectivos prazos de execução:");
  d.artefatos.forEach((a, i) => {
    const n = inteiro(a.semanas);
    p(`${romano(i + 1)} – `, campo(a.titulo, "título"), " (", campo(n === null ? null : `${n} ${n === 1 ? "semana" : "semanas"}`, "X semanas"), i === d.artefatos.length - 1 ? ")." : ");");
  });
  p(b("PARÁGRAFO 4º."), " Após a comunicação de entrega de cada artefato pela CONTRATADA, a CONTRATANTE terá o prazo de ", campo(numExt(d.diasValidacao), "X (extenso)"), " dias úteis para proceder com a validação ou solicitar os ajustes que julgar necessários. A ausência de manifestação da CONTRATANTE neste prazo será considerada como aprovação tácita do artefato, autorizando a CONTRATADA a prosseguir para a etapa subsequente.");
  p(b("PARÁGRAFO 5º."), " Fica estabelecido que o tempo despendido pela CONTRATADA para realizar os ajustes solicitados dentro do escopo, conforme definidos e limitados no Parágrafo 14, será contabilizado dentro do prazo total do projeto. Contudo, caso a solicitação seja caracterizada como serviço adicional, a contagem do prazo deste cronograma principal será suspensa até que as partes negociem e formalizem o respectivo aditivo contratual.");

  secao("VI. Do Pagamento");
  const parcelas = d.pagamento.parcelas;
  const metodo = ROTULO_METODO[d.pagamento.metodo];
  if (parcelas.length <= 1) {
    const q = parcelas[0];
    p(b("CLÁUSULA 9ª."), " Pela prestação dos serviços a CONTRATANTE pagará à CONTRATADA a quantia total de ", campo(valorComExtenso(d.pagamento.valorTotal), "R$ X (valor por extenso)"), ", em uma única parcela ", campo(q ? quandoParcela(q) : null, "quando é paga"), `, via ${metodo}.`);
  } else {
    p(b("CLÁUSULA 9ª."), " Pela prestação dos serviços a CONTRATANTE pagará à CONTRATADA a quantia total de ", campo(valorComExtenso(d.pagamento.valorTotal), "R$ X (valor por extenso)"), `, em ${parcelas.length} (${numeroPorExtenso(parcelas.length, true)}) parcelas, via ${metodo}, a saber:`);
    parcelas.forEach((q, i) => out.push({ tipo: "item", marcador: `${i + 1}ª`, partes: [campo(valorComExtenso(q.valor), "R$ X (valor por extenso)"), " ", campo(quandoParcela(q), "quando é paga"), i === parcelas.length - 1 ? "." : ";"] }));
  }
  if (d.artefatos.some((a) => a.valor.trim())) {
    p(b("PARÁGRAFO ÚNICO."), " O valor total estabelecido na Cláusula 9ª corresponde à soma dos valores atribuídos a cada artefato, conforme a seguir discriminado:");
    d.artefatos.forEach((a, i) => p(`${romano(i + 1)} – `, campo(a.titulo, "título"), ": ", campo(valorComExtenso(a.valor), "R$ X (valor por extenso)"), i === d.artefatos.length - 1 ? "." : ";"));
  }
  p(b("PARÁGRAFO 6º."), " Os honorários convencionados no presente contrato não se confundem com eventuais serviços prestados em outras áreas.");
  p(b("PARÁGRAFO 7º."), " Efetuados os pagamentos de cada parcela, serão emitidos recibos à CONTRATANTE, assinados pelo presidente da CONTRATADA. Além disso, ao término do projeto, a CONTRATADA emitirá nota fiscal referente ao valor total do contrato.");
  p(b("PARÁGRAFO 8º."), " Em caso de atraso no pagamento, incidirá sobre o valor devido uma multa de ", campo(pctExt(d.multaAtrasoPct), "X% (extenso)"), ", acrescida de juros de mora no percentual de ", campo(pctExt(d.jurosPct), "X% (extenso)"), " ao mês ou fração, calculados a partir do primeiro dia subsequente ao vencimento da parcela.");
  p(b("PARÁGRAFO 9º."), " O não pagamento de qualquer parcela por um período superior a ", campo(numExt(d.suspendeDias), "X (extenso)"), " dias dará à CONTRATADA o direito de suspender imediatamente a prestação dos serviços, sem prejuízo da continuidade da cobrança dos valores devidos pela CONTRATANTE.");

  secao("VII. Da Confidencialidade");
  p(b("CLÁUSULA 10."), " As partes se comprometem a manter em absoluto sigilo todas as informações confidenciais trocadas em razão deste contrato, não as utilizando para outros fins que não a execução do presente objeto.");
  p(b("PARÁGRAFO 10."), ' Entende-se como "Informação Confidencial", mas não se limitando a, o know-how, processos, dados técnicos, estratégias de negócio, e quaisquer outras informações, escritas ou verbais, reveladas por uma parte à outra.');

  secao("VIII. Da Proteção de Dados (LGPD)");
  p(b("CLÁUSULA 11."), " As partes se comprometem a tratar os dados pessoais envolvidos na execução deste contrato em total conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), utilizando-os única e exclusivamente para cumprir a finalidade a que se destinam e garantindo a segurança e a privacidade dos titulares.");

  secao("IX. Do Uso de Imagem");
  if (d.usoImagem) p(b("CLÁUSULA 12."), ' A CONTRATANTE autoriza a CONTRATADA a divulgar seu nome e o projeto em seu portfólio de clientes e materiais institucionais. Da mesma forma, a CONTRATADA autoriza o uso de seu nome, "Inteli Júnior", pela CONTRATANTE em seus materiais de divulgação.');
  else p(b("CLÁUSULA 12."), " Nenhuma das partes poderá divulgar o nome da outra ou o projeto em portfólio, materiais institucionais ou de divulgação sem autorização prévia e por escrito da outra parte.");

  secao("X. Da Rescisão");
  p(b("CLÁUSULA 13."), " O presente contrato poderá ser rescindido por justa causa pela parte inocente, caso a outra parte incorra em uma das seguintes situações:");
  for (const [m, t] of [
    ["a)", "Descumprimento de qualquer das cláusulas aqui dispostas;"],
    ["b)", "Insolvência, pedido de recuperação judicial ou falência;"],
  ] as const)
    out.push({ tipo: "item", marcador: m, partes: [t] });
  out.push({ tipo: "item", marcador: "c)", partes: ["Não pagamento de qualquer parcela por um período superior a ", campo(numExt(d.suspendeDias), "X (extenso)"), " dias;"] });
  out.push({ tipo: "item", marcador: "d)", partes: ["Falha da CONTRATANTE em fornecer as informações e documentos necessários ao desenvolvimento do projeto."] });
  p(b("CLÁUSULA 14."), " Ocorrendo a rescisão motivada por uma das partes, seja por justa causa ou por desistência injustificada, serão aplicadas as seguintes penalidades:");
  p(b("PARÁGRAFO 11."), " Ocorrendo a rescisão motivada pela CONTRATANTE, será devida uma multa penal calculada em ", campo(pctExt(d.multaRescisoriaPct), "X% (extenso)"), " sobre o valor total do contrato. Adicionalmente, a CONTRATANTE perderá eventuais valores já pagos.");
  p(b("PARÁGRAFO 12."), " Se a rescisão for motivada pela CONTRATADA, esta deverá restituir os valores pagos pela CONTRATANTE, devidamente atualizados, acrescidos de multa penal de ", campo(pctExt(d.multaRescisoriaPct), "X% (extenso)"), " sobre o valor total do contrato. Caso a prestação de serviços tenha sido parcial, a restituição e a multa serão calculadas de forma proporcional ao escopo não entregue.");
  p(b("PARÁGRAFO 13."), " Para fins de clareza, a eventual rescisão ou alteração de contratos que a CONTRATANTE mantenha com seus próprios clientes ou com terceiros, ainda que relacionados ao objeto deste instrumento, não configura justa causa para a rescisão do presente contrato. Caso a CONTRATANTE, em decorrência de tal fato, opte por rescindir o contrato com a CONTRATADA, o ato será considerado desistência unilateral e injustificada, sujeitando-a integralmente às penalidades previstas no Parágrafo 11º.");
  p(b("CLÁUSULA 15."), " A rescisão do presente instrumento não extinguirá os direitos e obrigações, decorrentes da celebração deste contrato e adquiridos durante sua vigência, que as partes tenham entre si e para com terceiros.");
  p(b("CLÁUSULA 16."), " Em caso de interesse mútuo, o presente contrato poderá ser destratado sem ônus para qualquer das partes.");

  secao("XI. Das Condições Gerais");
  p(b("CLÁUSULA 17."), " Qualquer serviço adicional, que represente uma alteração do escopo definido na Cláusula 3ª deste instrumento, será objeto de novo orçamento e, caso aprovado, formalizado por meio de um aditivo contratual.");
  p(b("PARÁGRAFO 14."), " Para ajustes dentro do escopo já acordado, a CONTRATANTE terá direito a solicitar até ", campo(numExt(d.rodadasAjuste, true), "X (extenso)"), " rodadas de alterações por fase do projeto. Uma vez esgotado este limite, qualquer nova solicitação de alteração será considerada serviço adicional e seguirá o procedimento descrito acima.");
  p(b("CLÁUSULA 18."), " Fica excluído qualquer tipo de relação de subordinação entre a CONTRATANTE e a CONTRATADA, não havendo, portanto, qualquer vínculo empregatício, social ou previdenciário entre elas.");
  p(b("CLÁUSULA 19."), " A declaração de nulidade de qualquer cláusula deste termo não prejudicará as demais, que continuarão em vigor e deverão ser integralmente cumpridas.");
  p(b("CLÁUSULA 20."), " Aplicam-se ao relacionamento entre as partes, de forma complementar a este instrumento, as normas dispostas pelo Código Civil e pela Lei nº 9.610/98 (Lei de Direitos Autorais).");
  p(b("CLÁUSULA 21."), " A CONTRATADA dará suporte técnico por ", campo(numExt(d.suporteMeses), "X (extenso)"), " meses após a entrega da plataforma com totais funcionalidades ativadas.");
  p(b("CLÁUSULA 22."), " Em caso de extinção da CONTRATANTE, os direitos e obrigações contraídos por força do presente contrato transmitem-se aos seus sucessores.");

  secao("XII. Do Foro");
  p(b("CLÁUSULA 23."), " Para dirimir quaisquer controvérsias oriundas do presente CONTRATO, as partes elegem o foro da Comarca de São Paulo.");
  p("Por estarem justos e contratados, firmam o presente instrumento, em duas vias de igual teor, junto a 1 (uma) testemunha.");
  return out;
}

/** "São Paulo, 10 de dezembro de 2026" (vazio = null). */
export function localEData(d: DadosContrato): string | null {
  const dia = diaPorExtenso(d.data);
  return dia ? `${d.local.trim() || "São Paulo"}, ${dia}` : null;
}

/** As linhas de assinatura e testemunha, depois das cláusulas. */
export function assinaturas(d: DadosContrato): { contratada: Parte; contratante: Parte; testemunha: { rotulo: string; valor: Parte }[] } {
  return {
    contratada: campo(d.contratada.repNome, "Nome do Presidente"),
    contratante: campo(d.contratante.repNome, ""),
    testemunha: [
      { rotulo: "Nome Testemunha 1: ", valor: campo(d.testemunha.nome, "Nome") },
      { rotulo: "CPF Testemunha 1: ", valor: campo(d.testemunha.cpf && formatarCpf(d.testemunha.cpf), "XXX.XXX.XXX-XX") },
      { rotulo: "Identidade Testemunha 1: ", valor: campo(d.testemunha.rg, "XX.XXX.XXX-X") },
    ],
  };
}

/** Texto corrido de um bloco (com o marcador no lugar do vazio). */
export function textoDasPartes(partes: Parte[]): string {
  return partes.map((x) => (typeof x === "string" ? x : "b" in x ? x.b : (x.v ?? x.ph))).join("");
}
