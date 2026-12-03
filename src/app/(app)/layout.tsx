import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { AvisoSemCredito } from "@/components/shell/aviso-sem-credito";
import { exigirUsuario } from "@/lib/auth/atual";
import { temPapelMinimo } from "@/lib/auth/papeis";
import { estadoSemCredito } from "@/lib/llm/alerta-credito";
import { COOKIE_AREA, lerArea } from "@/lib/auth/visibilidade";
import { resolverPaginaInicial } from "@/lib/preferencias/inicio";
import { obterPreferencias } from "@/lib/preferencias/servico";
import { acessoAdmFin } from "@/lib/admfin/acesso";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const usuario = await exigirUsuario();
  // Conta convidada confere nome e WhatsApp antes de ver a plataforma (só `null` trava; ver ./sessao).
  if (usuario.perfilConfirmadoEm === null) redirect("/bem-vindo");
  // GAB-46: só gestor/admin vê; estadoSemCredito nunca lança (erro vira log com ref e sem banner).
  // resolverPaginaInicial também nunca lança (banco fora → Minha Semana). Em paralelo: uma ida ao banco a menos no TTFB.
  const [semCredito, inicio, admfin] = await Promise.all([
    temPapelMinimo(usuario.papel, "GESTOR") ? estadoSemCredito() : null,
    resolverPaginaInicial(() => obterPreferencias(usuario.id)),
    acessoAdmFin(usuario),
  ]);
  const ultimaArea = lerArea((await cookies()).get(COOKIE_AREA)?.value);
  return (
    <AppShell usuario={usuario} inicio={inicio} ultimaArea={ultimaArea} veAdmFin={admfin.le}>
      {semCredito && <AvisoSemCredito desde={semCredito.desde} ultimoErro={semCredito.ultimoErro} />}
      {children}
    </AppShell>
  );
}
