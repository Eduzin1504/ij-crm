import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({ atual: undefined as unknown }));
vi.mock("./actions", () => ({ confirmarPrimeiroAcessoAction: vi.fn() }));
vi.mock("@/lib/auth/actions", () => ({ logoutAction: vi.fn() }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useActionState: () => [estado.atual, vi.fn(), false] };
});

const { BemVindoForm } = await import("./bem-vindo-form");

const montar = () => render(<BemVindoForm nome="Ana Sousa" email="ana@sou.inteli.edu.br" conta="Vendas · Membro" />);

describe("BemVindoForm", () => {
  it("nome vem preenchido e editável; WhatsApp é obrigatório; email e conta são só leitura", () => {
    estado.atual = undefined;
    const { container } = montar();
    const nome = screen.getByLabelText("Nome") as HTMLInputElement;
    expect(nome.value).toBe("Ana Sousa");
    expect(nome.readOnly).toBe(false);
    expect((screen.getByLabelText(/WhatsApp/) as HTMLInputElement).required).toBe(true);
    expect(screen.getByText("ana@sou.inteli.edu.br")).toBeTruthy();
    expect(screen.getByText(/Vendas · Membro/)).toBeTruthy();
    // Só nome e telefone vão para o servidor: nada de papel, área ou posição no form.
    const campos = [...container.querySelectorAll("input[name], select[name], textarea[name]")].map((c) => c.getAttribute("name"));
    expect(campos.sort()).toEqual(["nome", "telefone"]);
    expect(screen.getByRole("button", { name: "Entrar na plataforma" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sair" })).toBeTruthy();
  });

  it("'Continuar sem WhatsApp' só aparece depois do erro de número em uso", () => {
    estado.atual = undefined;
    const { unmount } = montar();
    expect(screen.queryByRole("button", { name: "Continuar sem WhatsApp" })).toBeNull();
    unmount();

    estado.atual = { erro: "Esse número já está em outra conta. Avise a Gestão.", telefoneEmUso: true };
    montar();
    expect(screen.getByRole("alert").textContent).toContain("Avise a Gestão");
    const pular = screen.getByRole("button", { name: "Continuar sem WhatsApp" }) as HTMLButtonElement;
    expect([pular.name, pular.value]).toEqual(["semTelefone", "1"]);
  });

  it("erro comum não libera o atalho", () => {
    estado.atual = { erro: "Telefone inválido. Use DDD + número." };
    montar();
    expect(screen.getByRole("alert").textContent).toContain("Telefone inválido");
    expect(screen.queryByRole("button", { name: "Continuar sem WhatsApp" })).toBeNull();
  });
});
