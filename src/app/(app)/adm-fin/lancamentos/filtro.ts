import { mesDe, somarMeses } from "@/lib/admfin/financeiro";

export type BuscaLancamentos = { de?: string | string[]; ate?: string | string[]; categoria?: string | string[] };
const um = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Filtro da URL (não confiável): mês inválido → padrão (mês passado até o atual). */
export function filtroDaBusca(b: BuscaLancamentos, hoje: string): { de: string; ate: string; categoria: string | null } {
  const atual = mesDe(hoje);
  let de = MES.test(um(b.de) ?? "") ? um(b.de)! : somarMeses(atual, -1);
  let ate = MES.test(um(b.ate) ?? "") ? um(b.ate)! : atual;
  if (de > ate) [de, ate] = [ate, de];
  const categoria = um(b.categoria)?.slice(0, 60) || null;
  return { de, ate, categoria };
}
