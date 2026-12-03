import { afterEach, describe, expect, it, vi } from "vitest";
import type { Transporte } from "@/lib/email/enviar";
import { enviarConvite, googleValePara } from "./enviar-convite";

const GOOGLE = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "segredo" };
const SMTP = { SMTP_HOST: "smtp.exemplo.com", SMTP_USUARIO: "u", SMTP_SENHA: "s", EMAIL_REMETENTE: "IJ <p@ij.com>", APP_URL: "https://crm.ij.com" };
const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;
const TOKEN = "f".repeat(64);
const PESSOA = { nome: "Ana", email: "ana@sou.inteli.edu.br", token: TOKEN };

function transporte(ok = true) {
  const sendMail = vi.fn<Transporte["sendMail"]>();
  if (ok) sendMail.mockResolvedValue({});
  else sendMail.mockRejectedValue(new Error("fora"));
  return { sendMail };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("googleValePara", () => {
  const lista = env({ ...GOOGLE, GOOGLE_DOMINIOS_PERMITIDOS: "sou.inteli.edu.br" });
  it("domínio da lista vale, em qualquer caixa", () => {
    expect(googleValePara("a@sou.inteli.edu.br", lista)).toBe(true);
    expect(googleValePara("A@SOU.INTELI.EDU.BR", lista)).toBe(true);
  });
  it("domínio de fora não vale", () => {
    expect(googleValePara("a@gmail.com", lista)).toBe(false);
    expect(googleValePara("a@xsou.inteli.edu.br", lista)).toBe(false);
  });
  it("lista vazia ou * = qualquer domínio", () => {
    expect(googleValePara("a@gmail.com", env(GOOGLE))).toBe(true);
    expect(googleValePara("a@gmail.com", env({ ...GOOGLE, GOOGLE_DOMINIOS_PERMITIDOS: "*" }))).toBe(true);
  });
  it("sem Google configurado não vale", () => {
    expect(googleValePara("a@sou.inteli.edu.br", env({ GOOGLE_DOMINIOS_PERMITIDOS: "sou.inteli.edu.br" }))).toBe(false);
  });
});

describe("enviarConvite", () => {
  it("email desligado: null e não tenta", async () => {
    const t = transporte();
    expect(await enviarConvite(PESSOA, { transporte: t, env: env({ APP_URL: "https://crm.ij.com" }) })).toBeNull();
    expect(t.sendMail).not.toHaveBeenCalled();
  });

  it("envia com o link do convite e, no domínio aceito, o login com Google", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const t = transporte();
    expect(await enviarConvite(PESSOA, { transporte: t, env: env({ ...SMTP, ...GOOGLE, GOOGLE_DOMINIOS_PERMITIDOS: "sou.inteli.edu.br" }) })).toBe(true);
    const m = t.sendMail.mock.calls[0][0];
    expect(m.to).toBe("ana@sou.inteli.edu.br");
    expect(m.text).toContain(`https://crm.ij.com/convite/${TOKEN}`);
    expect(m.text).toContain("https://crm.ij.com/login");
  });

  it("email fora do domínio do Google recebe só o link de senha", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const t = transporte();
    await enviarConvite({ ...PESSOA, email: "ana@gmail.com" }, { transporte: t, env: env({ ...SMTP, ...GOOGLE, GOOGLE_DOMINIOS_PERMITIDOS: "sou.inteli.edu.br" }) });
    const m = t.sendMail.mock.calls[0][0];
    expect(m.text).not.toContain("/login");
    expect(m.text).toContain(`/convite/${TOKEN}`);
  });

  it("falha do transporte: false", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await enviarConvite(PESSOA, { transporte: transporte(false), env: env(SMTP) })).toBe(false);
  });

  it("produção sem APP_URL: false, sem lançar", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const t = transporte();
    expect(await enviarConvite(PESSOA, { transporte: t, env: env({ ...SMTP, APP_URL: "", NODE_ENV: "production" }) })).toBe(false);
    expect(t.sendMail).not.toHaveBeenCalled();
  });

  it("o token nunca vai para o log", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    await enviarConvite(PESSOA, { transporte: transporte(), env: env(SMTP) });
    await enviarConvite(PESSOA, { transporte: transporte(false), env: env(SMTP) });
    const saida = [...info.mock.calls, ...erro.mock.calls].flat().join(" ");
    expect(saida).not.toContain(TOKEN);
    expect(saida).toContain("a***@sou.inteli.edu.br");
  });
});
