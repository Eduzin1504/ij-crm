import { describe, expect, it } from "vitest";
import { montarEmailConvite } from "./convite";

const BASE = { nome: "Ana Souza", email: "ana@sou.inteli.edu.br", link: "https://crm.ij.com/convite/abc123", urlLogin: "https://crm.ij.com/login" };

describe("montarEmailConvite", () => {
  it("assunto fixo", () => {
    expect(montarEmailConvite({ ...BASE, google: true }).assunto).toBe("Seu acesso à plataforma da Inteli Júnior");
  });

  it("com Google: botão principal para o login, link de senha depois", () => {
    const { texto, html } = montarEmailConvite({ ...BASE, google: true });
    for (const corpo of [texto, html]) {
      expect(corpo).toContain(BASE.urlLogin);
      expect(corpo).toContain(BASE.email);
      expect(corpo).toContain(BASE.link);
      expect(corpo).toContain("7 dias");
      expect(corpo).toMatch(/primeiro login com Google/);
      expect(corpo.indexOf(BASE.urlLogin)).toBeLessThan(corpo.indexOf(BASE.link));
    }
    expect(html).toMatch(/prefiro criar uma senha/i);
  });

  it("sem Google: só o link de criar senha", () => {
    const { texto, html } = montarEmailConvite({ ...BASE, google: false });
    for (const corpo of [texto, html]) {
      expect(corpo).not.toContain(BASE.urlLogin);
      expect(corpo).not.toContain("Google");
      expect(corpo).toContain(BASE.link);
      expect(corpo).toContain("7 dias");
    }
  });

  it("escapa o nome no HTML", () => {
    const { html, texto } = montarEmailConvite({ ...BASE, nome: "<b>Ana</b> & Cia", google: true });
    expect(html).toContain("&lt;b&gt;Ana&lt;/b&gt; &amp; Cia");
    expect(html).not.toContain("<b>Ana");
    expect(texto).toContain("<b>Ana</b> & Cia");
  });

  it("sem imagem nem endereço externo", () => {
    const { html } = montarEmailConvite({ ...BASE, google: true });
    expect(html).not.toContain("<img");
    const urls = html.match(/https?:\/\/[^\s"'<]+/g) ?? [];
    expect(urls.every((u) => u === BASE.link || u === BASE.urlLogin)).toBe(true);
  });
});
