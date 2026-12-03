/**
 * Envio de email por SMTP genérico (hoje: Brevo). Trocar de provedor = trocar variável de ambiente.
 *
 * Sem `SMTP_HOST`, `SMTP_USUARIO`, `SMTP_SENHA` e `EMAIL_REMETENTE` o email fica desligado e quem
 * chama segue como antes (link na tela). `enviarEmail` nunca lança: quem cadastra não perde o
 * cadastro porque o email não saiu. No log vai só o destinatário mascarado e o código do erro;
 * nunca o corpo (ele carrega o link do convite).
 */
import nodemailer from "nodemailer";
import { mascararEmail } from "@/lib/auth/conta";

export const EMAIL_TEMPO_LIMITE_MS = 10_000;

export type ConfigEmail = { host: string; porta: number; usuario: string; senha: string; remetente: string };
export type Mensagem = { para: string; assunto: string; texto: string; html: string };
export type Transporte = { sendMail(m: { from: string; to: string; subject: string; text: string; html: string }): Promise<unknown> };
export type ResultadoEnvio = { ok: true } | { ok: false; motivo: "DESLIGADO" | "FALHA" };

export function configEmail(env: NodeJS.ProcessEnv = process.env): ConfigEmail | null {
  const host = env.SMTP_HOST?.trim();
  const usuario = env.SMTP_USUARIO?.trim();
  const senha = env.SMTP_SENHA?.trim();
  const remetente = env.EMAIL_REMETENTE?.trim();
  if (!host || !usuario || !senha || !remetente) return null;
  const porta = Number(env.SMTP_PORT);
  return { host, porta: Number.isInteger(porta) && porta > 0 ? porta : 587, usuario, senha, remetente };
}

export function emailConfigurado(env: NodeJS.ProcessEnv = process.env): boolean {
  return configEmail(env) !== null;
}

/**
 * Opções do transporte. Fora da 465 (TLS desde o início) a conexão tem de subir para TLS com
 * STARTTLS (`requireTLS`): sem isso, um servidor que não o anuncie (ou alguém no meio do caminho)
 * faria a senha do SMTP e o link do convite trafegarem em texto puro.
 */
export function opcoesSmtp(cfg: ConfigEmail) {
  const tlsDireto = cfg.porta === 465;
  return {
    host: cfg.host,
    port: cfg.porta,
    secure: tlsDireto,
    requireTLS: !tlsDireto,
    auth: { user: cfg.usuario, pass: cfg.senha },
    connectionTimeout: EMAIL_TEMPO_LIMITE_MS,
    greetingTimeout: EMAIL_TEMPO_LIMITE_MS,
    socketTimeout: EMAIL_TEMPO_LIMITE_MS,
  };
}

function transporteSmtp(cfg: ConfigEmail): Transporte {
  return nodemailer.createTransport(opcoesSmtp(cfg));
}

/** Cabeçalho numa linha só: quebra de linha em assunto/destinatário é injeção de cabeçalho. */
const umaLinha = (v: string): string => v.replace(/[\r\n]+/g, " ").trim();

class TempoEsgotado extends Error {
  code = "TEMPO_ESGOTADO";
}

export async function enviarEmail(m: Mensagem, opcoes: { transporte?: Transporte; env?: NodeJS.ProcessEnv } = {}): Promise<ResultadoEnvio> {
  const cfg = configEmail(opcoes.env);
  if (!cfg) return { ok: false, motivo: "DESLIGADO" };
  const para = umaLinha(m.para);
  let relogio: ReturnType<typeof setTimeout> | undefined;
  try {
    const transporte = opcoes.transporte ?? transporteSmtp(cfg);
    // Limite próprio: não depende de o transporte honrar os timeouts dele.
    const limite = new Promise<never>((_, rejeitar) => {
      relogio = setTimeout(() => rejeitar(new TempoEsgotado()), EMAIL_TEMPO_LIMITE_MS);
    });
    await Promise.race([transporte.sendMail({ from: cfg.remetente, to: para, subject: umaLinha(m.assunto), text: m.texto, html: m.html }), limite]);
    return { ok: true };
  } catch (e) {
    const codigo = (e as { code?: unknown })?.code;
    console.error(`[email] falha no envio para=${mascararEmail(para)} codigo=${typeof codigo === "string" ? codigo : "desconhecido"}`);
    return { ok: false, motivo: "FALHA" };
  } finally {
    clearTimeout(relogio);
  }
}
