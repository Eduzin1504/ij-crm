"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, X } from "lucide-react";
import { cn } from "cn";
import { MensagemErro } from "@/components/erros/mensagem-erro";
import { Button } from "@/components/ui/button";
import { enviarAnexo } from "@/lib/anexos/cliente";
import { EXTENSOES_ACEITAS } from "@/lib/anexos/tipos";
import type { DocumentoDoCard } from "@/lib/contratos/contratos";
import type { FalhaUI } from "@/lib/erros/cliente";

const SIGLA: Record<string, string> = { PDF: "PDF", DOCX: "DOCX", MARKDOWN: "MD", TEXTO: "TXT", PNG: "PNG", JPEG: "JPG", WEBP: "IMG" };

/** Lista dos materiais do card por fase do upload, com a área de soltar arquivos (vira anexo do card). */
export function ListaDocumentos({ projetoId, grupos, aberto, abrir, envia }: { projetoId: string; grupos: { grupo: string; docs: DocumentoDoCard[] }[]; aberto: string | null; abrir: (d: DocumentoDoCard) => void; envia: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [sobre, setSobre] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<FalhaUI | null>(null);
  const total = grupos.reduce((a, g) => a + g.docs.length, 0);

  async function enviar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setEnviando(true);
    setErro(null);
    for (const f of Array.from(arquivos)) {
      const r = await enviarAnexo(projetoId, f);
      if (!r.ok) setErro({ ...r.falha, texto: `${f.name}: ${r.falha.texto}` });
    }
    setEnviando(false);
    router.refresh();
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="eyebrow">Materiais do card · {total}</p>
      <div className="flex flex-col">
        {grupos.map((g) => (
          <div key={g.grupo}>
            <p className="eyebrow pt-3 pb-1.5 text-[10.5px] text-fg-faint">{g.grupo}</p>
            {g.docs.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => abrir(d)}
                className={cn("grid w-full grid-cols-[34px_minmax(0,1fr)] items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 text-left hover:bg-surface-hover", aberto === d.id && "border-border bg-surface")}
              >
                <span className="grid h-9 w-[30px] place-items-end justify-center rounded border border-border-strong bg-surface pb-1 font-mono text-[8.5px] text-fg-mute">{SIGLA[d.tipo] ?? d.tipo}</span>
                <span className="min-w-0">
                  <b className="block truncate text-[13px] font-medium">{d.nome}</b>
                  <small className="block truncate text-[11.5px] text-fg-faint">{d.legenda}</small>
                </span>
              </button>
            ))}
          </div>
        ))}
        {total === 0 ? <p className="text-xs text-fg-faint">Nenhum material no card ainda.</p> : null}
      </div>
      {envia ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setSobre(true);
          }}
          onDragLeave={() => setSobre(false)}
          onDrop={(e) => {
            e.preventDefault();
            setSobre(false);
            void enviar(e.dataTransfer.files);
          }}
          className={cn("rounded-[10px] border border-dashed border-border-strong p-3 text-center text-[12.5px] text-fg-mute", sobre && "border-ring bg-surface")}
        >
          {enviando ? (
            "Enviando…"
          ) : (
            <>
              Solte arquivos aqui ou{" "}
              <button type="button" className="text-foreground underline" onClick={() => input.current?.click()}>
                escolha
              </button>
              <br />
              <span className="text-fg-faint">PDF, DOCX, MD e imagens até 10 MB · viram anexos do card</span>
            </>
          )}
          <input ref={input} type="file" multiple hidden accept={EXTENSOES_ACEITAS.join(",")} onChange={(e) => void enviar(e.target.files)} />
        </div>
      ) : null}
      <MensagemErro falha={erro} />
    </div>
  );
}

/** Destaca `q` no texto (busca da aba Texto). */
function Marcado({ texto, q }: { texto: string; q: string }) {
  if (!q.trim()) return <>{texto}</>;
  const partes = texto.split(new RegExp(`(${q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return (
    <>
      {partes.map((p, i) =>
        i % 2 ? (
          <mark key={i} className="bg-[#fff27a] text-black">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

type Conteudo = { tipo: "pdf"; url: string } | { tipo: "html"; html: string } | { tipo: "texto"; texto: string } | { tipo: "imagem"; url: string } | { tipo: "erro"; texto: string } | null;

async function lerTexto(url: string): Promise<string> {
  const r = await fetch(url);
  return r.ok ? r.text() : Promise.reject(new Error(await r.text()));
}

/**
 * Leitor nativo ao lado da folha: PDF no visualizador do navegador (blob, para não depender do
 * cabeçalho de download), DOCX como HTML (convertido e limpo no servidor), texto e imagem direto.
 * `usar` recebe o texto selecionado (DOCX/MD/TXT e a aba Texto do PDF) para "Usar no contrato".
 */
export function LeitorDocumento({ doc, fechar, usar }: { doc: DocumentoDoCard; fechar: () => void; usar?: (texto: string) => void }) {
  const [conteudo, setConteudo] = useState<Conteudo>(null);
  const [aba, setAba] = useState<"doc" | "texto">("doc");
  const [texto, setTexto] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [selecao, setSelecao] = useState("");
  const corpo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    let blob: string | null = null;
    const carregar = async (): Promise<Conteudo> => {
      if (doc.tipo === "PDF") {
        const r = await fetch(doc.url);
        if (!r.ok) throw new Error(await r.text());
        blob = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: "application/pdf" }));
        return { tipo: "pdf", url: blob };
      }
      if (doc.tipo === "DOCX") {
        const r = await fetch(`/api/anexos/${doc.id}/html`);
        if (!r.ok) throw new Error("Não deu para abrir o Word.");
        return { tipo: "html", html: ((await r.json()) as { html: string }).html };
      }
      if (doc.tipo === "MARKDOWN" || doc.tipo === "TEXTO") return { tipo: "texto", texto: await lerTexto(doc.textoUrl ?? `${doc.url}/texto`) };
      return { tipo: "imagem", url: doc.url };
    };
    carregar()
      .then((c) => vivo && setConteudo(c))
      .catch((e: Error) => vivo && setConteudo({ tipo: "erro", texto: e.message || "Não deu para abrir o documento." }));
    return () => {
      vivo = false;
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [doc]);

  useEffect(() => {
    if (aba !== "texto" || texto !== null || !doc.textoUrl) return;
    lerTexto(doc.textoUrl).then(setTexto, () => setTexto("Sem texto extraído."));
  }, [aba, texto, doc.textoUrl]);

  // Seleção dentro do leitor (o iframe do PDF não expõe a dele: por isso a aba Texto).
  useEffect(() => {
    if (!usar) return;
    const ver = () => {
      const s = window.getSelection();
      const dentro = s && s.rangeCount > 0 && corpo.current?.contains(s.getRangeAt(0).commonAncestorContainer);
      setSelecao(dentro ? s.toString().trim() : "");
    };
    document.addEventListener("selectionchange", ver);
    return () => document.removeEventListener("selectionchange", ver);
  }, [usar]);

  const papel = "mx-auto w-full max-w-[640px] bg-white p-[6%] text-[13px] leading-relaxed text-black shadow-sm";
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-2 py-1.5">
        <b className="max-w-[50%] truncate text-[13px] font-medium">{doc.nome}</b>
        <span className="font-mono text-[11.5px] text-fg-mute">{SIGLA[doc.tipo] ?? doc.tipo}</span>
        <span className="flex-1" />
        {doc.tipo === "PDF" && doc.textoUrl ? (
          <div className="flex rounded-lg border border-border p-0.5 text-xs">
            {(["doc", "texto"] as const).map((a) => (
              <button key={a} type="button" onClick={() => setAba(a)} className={cn("rounded-md px-2 py-0.5", aba === a ? "bg-muted text-foreground" : "text-fg-mute")}>
                {a === "doc" ? "PDF" : "Texto"}
              </button>
            ))}
          </div>
        ) : null}
        <a href={doc.url} download className="inline-flex size-7 items-center justify-center rounded-lg border border-border hover:bg-muted" aria-label="Baixar">
          <Download className="size-3.5" />
        </a>
        <Button type="button" size="sm" variant="outline" onClick={fechar}>
          <X className="size-3.5" /> Fechar
        </Button>
      </div>
      {usar && selecao ? (
        <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-2 py-1.5 text-xs">
          <span className="min-w-0 flex-1 truncate text-fg-soft">“{selecao}”</span>
          <Button type="button" size="xs" onClick={() => usar(selecao)}>
            Usar no contrato…
          </Button>
        </div>
      ) : null}
      <div ref={corpo} className="max-h-[calc(100vh-14rem)] min-h-[60vh] overflow-auto bg-muted p-4">
        {aba === "texto" ? (
          <div className="space-y-2">
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no texto" className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm" />
            <pre className={cn(papel, "font-sans whitespace-pre-wrap")}>{texto === null ? "Carregando…" : <Marcado texto={texto} q={busca} />}</pre>
          </div>
        ) : !conteudo ? (
          <p className="text-sm text-fg-faint">Carregando…</p>
        ) : conteudo.tipo === "erro" ? (
          <p className="text-sm text-danger">{conteudo.texto}</p>
        ) : conteudo.tipo === "pdf" ? (
          <iframe src={conteudo.url} title={doc.nome} className="h-[calc(100vh-17rem)] min-h-[60vh] w-full rounded bg-white" />
        ) : conteudo.tipo === "html" ? (
          // HTML reconstruído de lista fechada de tags no servidor (`sanitizarHtml`).
          <div className={cn(papel, "[&_h1]:text-lg [&_h1]:font-bold [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-2 [&_table]:border-collapse [&_td]:border [&_td]:p-1")} dangerouslySetInnerHTML={{ __html: conteudo.html }} />
        ) : conteudo.tipo === "texto" ? (
          <pre className={cn(papel, "font-sans whitespace-pre-wrap")}>{conteudo.texto}</pre>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- anexo autenticado, sem otimizador
          <img src={conteudo.url} alt={doc.nome} className="mx-auto max-w-full bg-white" />
        )}
      </div>
    </div>
  );
}

export function VoltarDaLeitura({ fechar }: { fechar: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={fechar}>
        <ArrowLeft className="size-3.5" /> Voltar à lista de documentos
      </Button>
      <span className="font-mono text-[11.5px] text-fg-faint">lendo ao lado da folha</span>
    </div>
  );
}
