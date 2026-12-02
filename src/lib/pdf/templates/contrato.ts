/**
 * Modelo do CONTRATO da IJ (template_contrato.pdf), em A4: capa com o logo e a rede cinza,
 * cabeçalho cinza (logo + conector) e a rede no rodapé. Texto em Arimo (métricas da Arial do
 * modelo), justificado, sem recuo de primeira linha; seções em negrito. As imagens são as do
 * próprio modelo (src/lib/pdf/imagens/contrato-*.png).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dirImagens, fontesIJ } from "../fontes";
import { nomeDaCapa } from "../nome-capa";
import type { Cor, ImagensTemplate, TemplatePdf } from "../tipos";

const PRETO: Cor = { r: 0, g: 0, b: 0 };
const LARGURA = 595.28;
const ALTURA = 841.89;
const MARGEM_LADO = 70;
const ALTURA_CABECALHO = LARGURA * (244 / 1784);
const LARGURA_RODAPE = LARGURA * 0.67;
const ALTURA_RODAPE = LARGURA_RODAPE * (196 / 1466);

let cache: Promise<ImagensTemplate> | null = null;
function imagensContrato(): Promise<ImagensTemplate> {
  cache ??= Promise.all(["contrato-capa.png", "contrato-cabecalho.png", "contrato-rodape.png"].map(async (n) => new Uint8Array(await readFile(path.join(dirImagens(), n)))))
    .then(([capa, cabecalho, rodape]) => ({ capa, cabecalho, rodape }))
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}

export const TEMPLATE_CONTRATO: TemplatePdf = {
  nome: "contrato",
  pagina: { largura: LARGURA, altura: ALTURA, margem: { topo: ALTURA_CABECALHO + 16, base: ALTURA_RODAPE + 14, esquerda: MARGEM_LADO, direita: MARGEM_LADO } },
  fontes: fontesIJ,
  imagens: imagensContrato,
  estilos: {
    texto: { tamanho: 11, entrelinha: 1.32, antes: 9, depois: 0, cor: PRETO, alinhar: "justificado" },
    titulo1: { tamanho: 17, entrelinha: 1.25, antes: 0, depois: 12, cor: PRETO, negrito: true, alinhar: "centro" },
    titulo2: { tamanho: 11, entrelinha: 1.3, antes: 16, depois: 2, cor: PRETO, negrito: true },
    titulo3: { tamanho: 11, entrelinha: 1.3, antes: 10, depois: 2, cor: PRETO, negrito: true },
    rotulo: { tamanho: 10, entrelinha: 1.4, antes: 0, depois: 0, cor: PRETO },
    tabela: { tamanho: 9.5, entrelinha: 1.3, antes: 8, depois: 10, cor: PRETO },
    tabelaCores: { cabecalho: { r: 0.4, g: 0.4, b: 0.4 }, textoCabecalho: { r: 1, g: 1, b: 1 }, borda: PRETO, total: { r: 0.93, g: 0.93, b: 0.93 } },
    recuoLista: 22,
    corLinha: PRETO,
  },
  capa(p, ctx, capa) {
    const { largura: W, altura: H } = ctx;
    p.imagem("capa", 0, 0, W, H);
    const direita = W * 0.882;
    const linha = (y: number, t: string, tamanho: number, negrito: boolean) => p.texto(t, direita, y, { tamanho, negrito, familia: "capa", cor: PRETO, alinhar: "direita" });
    let y = H * (1 - 0.636);
    linha(y, capa.titulo, 14, true);
    const nome = nomeDaCapa(capa.empresa);
    for (const l of nome.linhas) {
      y -= Math.min(nome.tamanho, 14) * 1.6;
      linha(y, l, Math.min(nome.tamanho, 14), false);
    }
    linha(y - 20, capa.data, 9.5, false);
    p.texto(capa.endereco, W / 2, H * (1 - 0.87), { tamanho: 9, familia: "capa", cor: PRETO, alinhar: "centro" });
    if (ctx.marca) p.texto(ctx.marca, W * 0.13, H * (1 - 0.06), { tamanho: 10, negrito: true, familia: "capa", cor: PRETO });
  },
  cabecalho(p, ctx) {
    p.imagem("cabecalho", 0, ctx.altura - ALTURA_CABECALHO, ctx.largura, ALTURA_CABECALHO);
  },
  rodape(p, ctx) {
    p.imagem("rodape", 0, 0, LARGURA_RODAPE, ALTURA_RODAPE);
    p.texto(`${ctx.pagina} / ${ctx.total}`, ctx.largura - MARGEM_LADO, 22, { tamanho: 8.5, cor: { r: 0.45, g: 0.45, b: 0.45 }, alinhar: "direita" });
    if (ctx.marca) p.texto(ctx.marca, ctx.largura - MARGEM_LADO, 36, { tamanho: 9, negrito: true, cor: PRETO, alinhar: "direita" });
  },
};
