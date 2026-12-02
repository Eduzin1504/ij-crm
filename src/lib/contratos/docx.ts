/**
 * DOCX → HTML para o leitor de documentos do contrato. O `mammoth` gera HTML semântico simples;
 * por cima dele, `sanitizarHtml` RECONSTRÓI cada tag a partir de uma lista fechada (sem nenhum
 * atributo além de `src` de imagem embutida e `colspan`/`rowspan`): link, estilo e evento não passam.
 */
import mammoth from "mammoth";

const TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "sub", "sup", "ul", "ol", "li", "table", "thead", "tbody", "tr", "td", "th", "br", "img", "blockquote", "pre", "code"]);
const VAZIAS = new Set(["br", "img"]);
const IMG_OK = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;

function atributos(tag: string, brutos: string): string {
  const out: string[] = [];
  for (const m of brutos.matchAll(/([a-zA-Z-]+)\s*=\s*"([^"]*)"/g)) {
    const [, nome, valor] = m;
    if (tag === "img" && nome === "src" && IMG_OK.test(valor)) out.push(` src="${valor}"`);
    if ((tag === "td" || tag === "th") && (nome === "colspan" || nome === "rowspan") && /^\d{1,2}$/.test(valor)) out.push(` ${nome}="${valor}"`);
  }
  return out.join("");
}

/** Só as tags da lista, sem atributos perigosos; texto solto com `<`/`>` é escapado. Puro. */
export function sanitizarHtml(html: string): string {
  let saida = "";
  let ultimo = 0;
  const escapar = (t: string) => t.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g)) {
    saida += escapar(html.slice(ultimo, m.index));
    ultimo = m.index + m[0].length;
    const tag = m[2].toLowerCase();
    if (!TAGS.has(tag)) continue;
    if (m[1]) saida += VAZIAS.has(tag) ? "" : `</${tag}>`;
    else if (tag === "img" && !atributos(tag, m[3])) continue;
    else saida += `<${tag}${atributos(tag, m[3])}>`;
  }
  return saida + escapar(html.slice(ultimo));
}

export async function docxParaHtml(bytes: Uint8Array): Promise<string> {
  const r = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) });
  return sanitizarHtml(r.value);
}
