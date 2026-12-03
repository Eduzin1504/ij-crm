/**
 * Links que saem da plataforma (convite, redefinição, login) a partir de `APP_URL`.
 * Fail-closed em produção (§4.6): link errado = convite inutilizável em silêncio.
 */
function base(env: NodeJS.ProcessEnv): string {
  const b = env.APP_URL?.replace(/\/+$/, "");
  if (b) return b;
  if (env.NODE_ENV === "production") throw new Error("APP_URL não configurada");
  return "http://localhost:3000";
}

export function linkConvite(token: string, caminho: "convite" | "redefinir" = "convite", env: NodeJS.ProcessEnv = process.env): string {
  return `${base(env)}/${caminho}/${token}`;
}

export function urlLogin(env: NodeJS.ProcessEnv = process.env): string {
  return `${base(env)}/login`;
}
