import { afterEach, describe, expect, it, vi } from "vitest";
import { EMAIL_TEMPO_LIMITE_MS, configEmail, emailConfigurado, enviarEmail, opcoesSmtp, type Transporte } from "./enviar";

const ENV = {
  SMTP_HOST: "smtp.exemplo.com",
  SMTP_USUARIO: "login@smtp",
  SMTP_SENHA: "segredo",
  EMAIL_REMETENTE: "Inteli Júnior <plataforma@ij.com>",
} as unknown as NodeJS.ProcessEnv;

const MSG = { para: "ana.nova@ij.com", assunto: "Assunto", texto: "corpo-secreto", html: "<p>corpo-secreto</p>" };

function transporteOk() {
  const sendMail = vi.fn<Transporte["sendMail"]>().mockResolvedValue({});
  return { sendMail };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("configEmail", () => {
  it.each(["SMTP_HOST", "SMTP_USUARIO", "SMTP_SENHA", "EMAIL_REMETENTE"])("sem %s o email fica desligado", (chave) => {
    const env = { ...ENV, [chave]: "  " } as NodeJS.ProcessEnv;
    expect(configEmail(env)).toBeNull();
    expect(emailConfigurado(env)).toBe(false);
  });

  it("porta padrão 587; SMTP_PORT troca", () => {
    expect(configEmail(ENV)?.porta).toBe(587);
    expect(configEmail({ ...ENV, SMTP_PORT: "2525" } as NodeJS.ProcessEnv)?.porta).toBe(2525);
    expect(configEmail({ ...ENV, SMTP_PORT: "abc" } as NodeJS.ProcessEnv)?.porta).toBe(587);
    expect(emailConfigurado(ENV)).toBe(true);
  });
});

describe("enviarEmail", () => {
  it("sem configuração: DESLIGADO e não chama o transporte", async () => {
    const t = transporteOk();
    expect(await enviarEmail(MSG, { transporte: t, env: {} as NodeJS.ProcessEnv })).toEqual({ ok: false, motivo: "DESLIGADO" });
    expect(t.sendMail).not.toHaveBeenCalled();
  });

  it("envia com o remetente configurado", async () => {
    const t = transporteOk();
    expect(await enviarEmail(MSG, { transporte: t, env: ENV })).toEqual({ ok: true });
    expect(t.sendMail).toHaveBeenCalledWith({
      from: "Inteli Júnior <plataforma@ij.com>",
      to: "ana.nova@ij.com",
      subject: "Assunto",
      text: "corpo-secreto",
      html: "<p>corpo-secreto</p>",
    });
  });

  it("falha do transporte vira FALHA, sem lançar e sem o corpo no log", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const t = { sendMail: vi.fn<Transporte["sendMail"]>().mockRejectedValue(Object.assign(new Error("corpo-secreto recusado"), { code: "EAUTH" })) };
    expect(await enviarEmail(MSG, { transporte: t, env: ENV })).toEqual({ ok: false, motivo: "FALHA" });
    const saida = erro.mock.calls.flat().join(" ");
    expect(saida).toContain("a***@ij.com");
    expect(saida).toContain("EAUTH");
    expect(saida).not.toContain("corpo-secreto");
    expect(saida).not.toContain("ana.nova");
  });

  it("tira quebra de linha do assunto e do destinatário", async () => {
    const t = transporteOk();
    await enviarEmail({ ...MSG, assunto: "a\r\nBcc: x@y.com", para: "ana@ij.com\r\nBcc: z@y.com" }, { transporte: t, env: ENV });
    const enviado = t.sendMail.mock.calls[0][0];
    expect(enviado.subject).not.toMatch(/[\r\n]/);
    expect(enviado.to).not.toMatch(/[\r\n]/);
  });

  it("transporte que não responde: desiste no tempo limite", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const t = { sendMail: vi.fn<Transporte["sendMail"]>().mockReturnValue(new Promise(() => {})) };
    const p = enviarEmail(MSG, { transporte: t, env: ENV });
    await vi.advanceTimersByTimeAsync(EMAIL_TEMPO_LIMITE_MS);
    expect(await p).toEqual({ ok: false, motivo: "FALHA" });
  });
});

describe("opcoesSmtp", () => {
  it("587 exige STARTTLS: sem ele não manda senha nem link em texto puro", () => {
    const o = opcoesSmtp(configEmail(ENV)!);
    expect(o).toMatchObject({ host: "smtp.exemplo.com", port: 587, secure: false, requireTLS: true });
  });

  it("465 já nasce em TLS", () => {
    const o = opcoesSmtp(configEmail({ ...ENV, SMTP_PORT: "465" } as NodeJS.ProcessEnv)!);
    expect(o).toMatchObject({ port: 465, secure: true, requireTLS: false });
  });
});
