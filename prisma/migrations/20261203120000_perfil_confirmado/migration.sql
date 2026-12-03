-- Primeiro acesso: conta convidada confere nome e WhatsApp em /bem-vindo antes de entrar.
-- O DEFAULT preenche quem já existe (cadastrado no modelo antigo): ninguém atual passa pela tela.
-- Só o convite novo grava NULL (src/lib/auth/usuarios.ts).
ALTER TABLE "usuario" ADD COLUMN "perfil_confirmado_em" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;
