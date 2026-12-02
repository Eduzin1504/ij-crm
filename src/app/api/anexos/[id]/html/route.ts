/**
 * GET /api/anexos/[id]/html — anexo .docx como HTML (JSON `{ html }`) para o leitor de documentos
 * do contrato. Mesmas regras de leitura do download (../route.ts). O HTML sai reconstruído de uma
 * lista fechada de tags (`sanitizarHtml`): nada de link, estilo, evento ou imagem externa.
 */
import { NextResponse } from "next/server";
import { obterAnexoParaDownload } from "@/lib/anexos/anexos";
import { lerArquivo } from "@/lib/anexos/armazenamento";
import { ehIdDeAnexo, erroInesperado, naoEncontrado, semSessao } from "@/lib/anexos/resposta";
import { MIME_ANEXO } from "@/lib/anexos/tipos";
import { usuarioAtual } from "@/lib/auth/atual";
import { docxParaHtml } from "@/lib/contratos/docx";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!(await usuarioAtual())) return semSessao();
    const { id } = await params;
    if (!ehIdDeAnexo(id)) return naoEncontrado();
    const anexo = await obterAnexoParaDownload(id);
    if (!anexo || anexo.mime !== MIME_ANEXO.DOCX) return naoEncontrado();
    const html = await docxParaHtml(new Uint8Array(await lerArquivo(anexo.id)));
    return NextResponse.json({ html }, { headers: { "cache-control": "private, no-store" } });
  } catch (e) {
    return erroInesperado("api.anexos.html", e);
  }
}
