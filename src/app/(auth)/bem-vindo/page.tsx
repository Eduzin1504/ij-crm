import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth/atual";
import { descreverConta } from "@/lib/gg/modelo";
import { BemVindoForm } from "./bem-vindo-form";

export const metadata = { title: "Bem-vindo(a)" };

/**
 * Primeiro acesso de conta convidada. O layout de `(app)` manda para cá quem tem
 * `perfilConfirmadoEm` nulo; sem sessão, o proxy/`exigirUsuario` manda ao login.
 */
export default async function BemVindoPage() {
  const usuario = await exigirUsuario();
  if (usuario.perfilConfirmadoEm !== null) redirect("/");
  return (
    <>
      <p className="eyebrow mb-2">primeiro acesso</p>
      <h1 className="text-2xl font-semibold tracking-tight">Bem-vindo(a) à plataforma da Inteli Júnior</h1>
      <p className="mt-1 mb-6 text-sm text-fg-mute">Confira seus dados para entrar.</p>
      <BemVindoForm nome={usuario.nome} email={usuario.email} conta={descreverConta(usuario)} />
    </>
  );
}
