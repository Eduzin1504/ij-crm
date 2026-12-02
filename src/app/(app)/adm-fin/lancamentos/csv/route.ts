import { acessoAdmFin } from "@/lib/admfin/acesso";
import { deCentavos, ultimoDiaDoMes } from "@/lib/admfin/financeiro";
import { ROTULO_METODO, carregarBase } from "@/lib/admfin/servico";
import { usuarioAtual } from "@/lib/auth/atual";
import { diaEmFuso } from "@/lib/projetos/aging";
import { filtroDaBusca } from "../filtro";

export const dynamic = "force-dynamic";

const cel = (v: string) => (/[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** CSV dos lançamentos realizados do filtro (separador `;`, decimal com vírgula: abre direto no Excel pt-BR). */
export async function GET(req: Request): Promise<Response> {
  const u = await usuarioAtual();
  if (!u || !(await acessoAdmFin(u)).le) return new Response("Não encontrado", { status: 404 });
  const q = new URL(req.url).searchParams;
  const f = filtroDaBusca({ de: q.get("de") ?? undefined, ate: q.get("ate") ?? undefined, categoria: q.get("categoria") ?? undefined }, diaEmFuso(new Date()));
  const de = `${f.de}-01`;
  const ate = `${f.ate}-${ultimoDiaDoMes(f.ate)}`;
  const { lancamentos } = await carregarBase();
  const linhas = lancamentos
    .filter((l) => l.dia >= de && l.dia <= ate && (!f.categoria || l.categoria === f.categoria))
    .map((l) => [l.dia, l.descricao, l.projeto?.titulo ?? "", l.categoria, ROTULO_METODO[l.metodo], l.realizado ? "realizado" : "previsto", l.estorno ? "sim" : "", deCentavos(l.valor).replace(".", ",")].map(cel).join(";"));
  const corpo = "﻿" + ["data;descricao;projeto;categoria;metodo;status;estorno;valor", ...linhas].join("\r\n");
  return new Response(corpo, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="lancamentos-${f.de}-a-${f.ate}.csv"`, "cache-control": "no-store" } });
}
