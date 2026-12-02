/**
 * GET /api/projetos/[id]/contrato/pdf — PDF do contrato, aberto no navegador. Rascunho e em revisão
 * saem como prévia (marca em toda página); de "pronto para assinatura" em diante, a versão final.
 * Leitura: quem abre a tela do contrato (`acessoAoContrato`).
 */
import { erroInesperado, respostaTexto, semSessao } from "@/lib/anexos/resposta";
import { cabecalhoDownload } from "@/lib/anexos/tipos";
import { usuarioAtual } from "@/lib/auth/atual";
import { acessoAoContrato, pdfDoContrato } from "@/lib/contratos/contratos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const eu = await usuarioAtual();
    if (!eu) return semSessao();
    const { id } = await params;
    if (id.length > 64) return respostaTexto(400, "Link inválido.");
    if (!(await acessoAoContrato(eu, id))?.le) return respostaTexto(403, "Você não tem acesso a este contrato.");
    const r = await pdfDoContrato(id);
    if (!r) return respostaTexto(404, "Este projeto ainda não tem contrato.");
    const baixar = new URL(req.url).searchParams.get("baixar") === "1";
    const disp = cabecalhoDownload(r.nomeArquivo);
    return new Response(new Uint8Array(r.bytes), {
      headers: {
        "content-type": "application/pdf",
        "content-length": String(r.bytes.length),
        "content-disposition": baixar ? disp : disp.replace(/^attachment/, "inline"),
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    return erroInesperado("api.contrato.pdf", e);
  }
}
