/**
 * Email de convite: texto puro + HTML simples (sem imagem nem recurso externo, para não cair em
 * filtro). Com Google valendo para o email da pessoa, o botão principal é o login; o link de
 * criar senha fica como alternativa. Sem Google, só o link.
 */
import { CONVITE_VALIDADE_DIAS } from "@/lib/auth/convite";

export const ASSUNTO_CONVITE = "Seu acesso à plataforma da Inteli Júnior";

const escapar = (v: string): string =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const CORAL = "#ff4d3a";

function botao(url: string, rotulo: string): string {
  return `<a href="${escapar(url)}" style="display:inline-block;background:${CORAL};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px">${escapar(rotulo)}</a>`;
}

export function montarEmailConvite(p: { nome: string; email: string; link: string; urlLogin: string; google: boolean }): { assunto: string; texto: string; html: string } {
  const validade = `${CONVITE_VALIDADE_DIAS} dias`;
  const nome = p.nome.trim();

  const texto = p.google
    ? [
        `Olá, ${nome}!`,
        "",
        "Você foi cadastrado(a) na plataforma da Inteli Júnior.",
        "",
        `Para entrar, abra ${p.urlLogin} e clique em "Entrar com Google" usando ${p.email}.`,
        "",
        `Prefere criar uma senha? Use este link (vale ${validade}):`,
        p.link,
        "Ele deixa de valer depois do primeiro login com Google.",
        "",
        "No primeiro acesso você confere seu nome e informa seu WhatsApp.",
        "",
        "Se você não esperava este email, pode ignorar.",
      ].join("\n")
    : [
        `Olá, ${nome}!`,
        "",
        "Você foi cadastrado(a) na plataforma da Inteli Júnior.",
        "",
        `Para entrar, crie sua senha por este link (vale ${validade}):`,
        p.link,
        "",
        "No primeiro acesso você confere seu nome e informa seu WhatsApp.",
        "",
        "Se você não esperava este email, pode ignorar.",
      ].join("\n");

  const paragrafo = (conteudo: string) => `<p style="margin:0 0 16px;line-height:1.5">${conteudo}</p>`;
  const miolo = p.google
    ? [
        paragrafo(`Para entrar, use <strong>Entrar com Google</strong> com a conta <strong>${escapar(p.email)}</strong>.`),
        paragrafo(botao(p.urlLogin, "Entrar com Google")),
        paragrafo(
          `<a href="${escapar(p.link)}" style="color:${CORAL}">Prefiro criar uma senha</a> (link válido por ${validade}; deixa de valer depois do primeiro login com Google).`,
        ),
      ]
    : [paragrafo(`Para entrar, crie sua senha. O link vale ${validade}.`), paragrafo(botao(p.link, "Criar minha senha"))];

  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1c1c1c;max-width:520px;margin:0 auto;padding:24px">`,
    paragrafo(`Olá, ${escapar(nome)}!`),
    paragrafo("Você foi cadastrado(a) na plataforma da Inteli Júnior."),
    ...miolo,
    paragrafo("No primeiro acesso você confere seu nome e informa seu WhatsApp."),
    `<p style="margin:24px 0 0;font-size:12px;color:#777777">Se você não esperava este email, pode ignorar.</p>`,
    `</div>`,
  ].join("");

  return { assunto: ASSUNTO_CONVITE, texto, html };
}
