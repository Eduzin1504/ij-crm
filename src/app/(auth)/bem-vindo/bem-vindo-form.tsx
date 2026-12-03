"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { logoutAction } from "@/lib/auth/actions";
import { confirmarPrimeiroAcessoAction } from "./actions";

/**
 * Primeiro acesso: a pessoa confere o nome e informa o WhatsApp. Só esses dois campos vão ao
 * servidor; email e conta aparecem para leitura (são de quem cadastrou).
 */
export function BemVindoForm({ nome, email, conta }: { nome: string; email: string; conta: string }) {
  const [estado, action, pendente] = useActionState(confirmarPrimeiroAcessoAction, undefined);
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="nome">Nome</Label>
          {/* O React repõe o defaultValue depois da action: devolvemos o que a pessoa digitou. */}
          <Input id="nome" name="nome" required minLength={2} autoComplete="name" defaultValue={estado?.nome ?? nome} autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="telefone">WhatsApp (DDD + número)</Label>
          <Input id="telefone" name="telefone" required inputMode="tel" autoComplete="tel" placeholder="11 99999-8888" defaultValue={estado?.telefone ?? ""} />
          <p className="text-xs text-fg-faint">É por ele que o bot do grupo reconhece você.</p>
        </div>
        <dl className="space-y-1 rounded-lg border border-border bg-muted p-3 text-sm">
          <div className="flex gap-2">
            <dt className="text-fg-faint">Email</dt>
            <dd className="font-mono text-fg-soft">{email}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-fg-faint">Conta</dt>
            <dd>{conta}</dd>
          </div>
        </dl>
        {estado?.erro ? (
          <p role="alert" className="text-sm text-danger">
            {estado.erro}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={pendente}>
          {pendente ? "Salvando…" : "Entrar na plataforma"}
        </Button>
        {estado?.telefoneEmUso ? (
          <Button type="submit" name="semTelefone" value="1" variant="outline" className="w-full" disabled={pendente}>
            Continuar sem WhatsApp
          </Button>
        ) : null}
      </form>
      <form action={logoutAction}>
        <Button type="submit" variant="ghost" className="w-full">
          Sair
        </Button>
      </form>
    </div>
  );
}
