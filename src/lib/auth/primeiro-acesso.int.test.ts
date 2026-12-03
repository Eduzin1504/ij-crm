import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dbTeste, limparBanco } from "@/test/db";
import { confirmarPrimeiroAcesso } from "./primeiro-acesso";

const db = dbTeste();

async function convidada(extra: { comMembro?: boolean } = {}) {
  const u = await db.usuario.create({
    data: { nome: "Ana Sousa", email: "ana@ij.test", papel: "VENDEDOR", area: "VENDAS", cargos: ["GP"], perfilConfirmadoEm: null },
  });
  if (extra.comMembro) await db.membro.create({ data: { nome: "Ana Sousa", email: "ana@ij.test", usuarioId: u.id } });
  return u;
}

const atual = (id: string) => db.usuario.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await limparBanco(["membro", "sessao", "usuario_foto", "usuario"]);
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("confirmarPrimeiroAcesso", () => {
  it("grava nome, telefone e a data; a ficha do G&G acompanha o nome", async () => {
    const u = await convidada({ comMembro: true });
    const agora = new Date("2026-12-03T12:00:00Z");
    expect(await confirmarPrimeiroAcesso(u, { nome: "  Ana Souza  ", telefone: "(11) 99999-8888" }, agora)).toEqual({ ok: true });
    const d = await atual(u.id);
    expect(d.nome).toBe("Ana Souza");
    expect(d.telefoneWhatsapp).toBe("+5511999998888");
    expect(d.perfilConfirmadoEm?.toISOString()).toBe(agora.toISOString());
    expect((await db.membro.findUniqueOrThrow({ where: { usuarioId: u.id } })).nome).toBe("Ana Souza");
  });

  it("funciona sem ficha ligada e não mexe em papel, área nem cargos", async () => {
    const u = await convidada();
    expect((await confirmarPrimeiroAcesso(u, { nome: "Ana", telefone: "11999998888" })).ok).toBe(true);
    const d = await atual(u.id);
    expect([d.papel, d.area, d.cargos]).toEqual(["VENDEDOR", "VENDAS", ["GP"]]);
  });

  it("nome curto e telefone vazio são recusados sem gravar nada", async () => {
    const u = await convidada();
    expect(await confirmarPrimeiroAcesso(u, { nome: "A", telefone: "11999998888" })).toEqual({ ok: false, erro: "NOME_CURTO" });
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "  " })).toEqual({ ok: false, erro: "TELEFONE_OBRIGATORIO" });
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "123" })).toEqual({ ok: false, erro: "TELEFONE_INVALIDO" });
    const d = await atual(u.id);
    expect(d.perfilConfirmadoEm).toBeNull();
    expect(d.nome).toBe("Ana Sousa");
  });

  it("telefone de outra conta (mesmo desativada): recusa; com semTelefone, entra sem número", async () => {
    await db.usuario.create({ data: { nome: "Antiga", email: "antiga@ij.test", ativo: false, telefoneWhatsapp: "+5511999998888" } });
    const u = await convidada();
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "11999998888" })).toEqual({ ok: false, erro: "TELEFONE_EM_USO" });
    expect((await atual(u.id)).perfilConfirmadoEm).toBeNull();

    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "11999998888", semTelefone: true })).toEqual({ ok: true });
    const d = await atual(u.id);
    expect(d.telefoneWhatsapp).toBeNull();
    expect(d.nome).toBe("Ana Souza");
    expect(d.perfilConfirmadoEm).not.toBeNull();
  });

  it("semTelefone forjado não pula o campo: número livre é gravado, vazio é recusado", async () => {
    const u = await convidada();
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "", semTelefone: true })).toEqual({ ok: false, erro: "TELEFONE_OBRIGATORIO" });
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "11999998888", semTelefone: true })).toEqual({ ok: true });
    expect((await atual(u.id)).telefoneWhatsapp).toBe("+5511999998888");
  });

  it("segundo envio (duplo clique) não dá erro nem regrava", async () => {
    const u = await convidada();
    const primeira = new Date("2026-12-03T12:00:00Z");
    await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "11999998888" }, primeira);
    const sessaoNova = { ...u, perfilConfirmadoEm: primeira };
    expect(await confirmarPrimeiroAcesso(sessaoNova, { nome: "Outro Nome", telefone: "11888887777" }, new Date("2026-12-04T12:00:00Z"))).toEqual({ ok: true });
    // Sessão velha (carregada antes da confirmação) também não regrava a data.
    expect(await confirmarPrimeiroAcesso(u, { nome: "Ana Souza", telefone: "11999998888" }, new Date("2026-12-05T12:00:00Z"))).toEqual({ ok: true });
    const d = await atual(u.id);
    expect(d.perfilConfirmadoEm?.toISOString()).toBe(primeira.toISOString());
    expect(d.nome).toBe("Ana Souza");
  });
});
