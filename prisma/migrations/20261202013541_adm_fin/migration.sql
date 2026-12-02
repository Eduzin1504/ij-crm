-- CreateEnum
CREATE TYPE "MetodoPagamento" AS ENUM ('PIX', 'BOLETO', 'TRANSFERENCIA', 'CARTAO', 'DEBITO', 'DINHEIRO');

-- CreateEnum
CREATE TYPE "StatusLancamento" AS ENUM ('REALIZADO', 'PREVISTO');

-- CreateEnum
CREATE TYPE "FrequenciaRecorrencia" AS ENUM ('MENSAL', 'TRIMESTRAL', 'ANUAL');

-- CreateEnum
CREATE TYPE "StatusContrato" AS ENUM ('RASCUNHO', 'EM_REVISAO', 'PRONTO_PARA_ASSINATURA', 'ENVIADO', 'ASSINADO');

-- CreateEnum
CREATE TYPE "ParecerRevisao" AS ENUM ('PENDENTE', 'APROVADO', 'AJUSTE');

-- AlterTable
ALTER TABLE "area_org" ADD COLUMN     "eh_adm_fin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "lancamento" (
    "id" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "categoria" TEXT NOT NULL,
    "metodo" "MetodoPagamento" NOT NULL,
    "status" "StatusLancamento" NOT NULL DEFAULT 'REALIZADO',
    "oportunidade_id" TEXT,
    "parcela_id" TEXT,
    "recorrencia_id" TEXT,
    "estorno_de_id" TEXT,
    "observacao" TEXT,
    "criado_por_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lancamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recorrencia" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "frequencia" "FrequenciaRecorrencia" NOT NULL,
    "dia" INTEGER NOT NULL,
    "mes" INTEGER,
    "metodo" "MetodoPagamento" NOT NULL,
    "categoria" TEXT NOT NULL,
    "responsavel_id" TEXT,
    "inicio" DATE NOT NULL,
    "fim" DATE,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recorrencia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parcela" (
    "id" TEXT NOT NULL,
    "oportunidade_id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "valor" DECIMAL(14,2) NOT NULL,
    "vencimento" DATE,
    "marco" TEXT,
    "metodo" "MetodoPagamento" NOT NULL,
    "pago_em" DATE,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "parcela_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "config_financeira" (
    "id" TEXT NOT NULL DEFAULT 'unica',
    "saldo_inicial" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "saldo_inicial_em" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "imposto_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "taxa_boleto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "taxa_cartao_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "chance_por_fase" JSONB NOT NULL DEFAULT '{}',
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "config_financeira_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contrato" (
    "id" TEXT NOT NULL,
    "oportunidade_id" TEXT NOT NULL,
    "status" "StatusContrato" NOT NULL DEFAULT 'RASCUNHO',
    "estruturado" JSONB NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "caneta_id" TEXT,
    "criado_por_id" TEXT NOT NULL,
    "enviado_em" TIMESTAMP(3),
    "enviado_para" TEXT,
    "assinado_em" TIMESTAMP(3),
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contrato_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contrato_versao" (
    "id" TEXT NOT NULL,
    "contrato_id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "estruturado" JSONB NOT NULL,
    "nota" TEXT,
    "autor_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contrato_versao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contrato_revisao" (
    "id" TEXT NOT NULL,
    "contrato_id" TEXT NOT NULL,
    "versao" INTEGER NOT NULL,
    "lado" "Area" NOT NULL,
    "pedido" TEXT,
    "pedido_por_id" TEXT NOT NULL,
    "pedido_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parecer" "ParecerRevisao" NOT NULL DEFAULT 'PENDENTE',
    "comentario" TEXT,
    "respondido_por_id" TEXT,
    "respondido_em" TIMESTAMP(3),

    CONSTRAINT "contrato_revisao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lancamento_parcela_id_key" ON "lancamento"("parcela_id");

-- CreateIndex
CREATE UNIQUE INDEX "lancamento_estorno_de_id_key" ON "lancamento"("estorno_de_id");

-- CreateIndex
CREATE INDEX "lancamento_data_idx" ON "lancamento"("data");

-- CreateIndex
CREATE INDEX "lancamento_oportunidade_id_idx" ON "lancamento"("oportunidade_id");

-- CreateIndex
CREATE INDEX "parcela_vencimento_idx" ON "parcela"("vencimento");

-- CreateIndex
CREATE UNIQUE INDEX "parcela_oportunidade_id_numero_key" ON "parcela"("oportunidade_id", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "contrato_oportunidade_id_key" ON "contrato"("oportunidade_id");

-- CreateIndex
CREATE UNIQUE INDEX "contrato_versao_contrato_id_numero_key" ON "contrato_versao"("contrato_id", "numero");

-- CreateIndex
CREATE INDEX "contrato_revisao_contrato_id_versao_idx" ON "contrato_revisao"("contrato_id", "versao");

-- AddForeignKey
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_oportunidade_id_fkey" FOREIGN KEY ("oportunidade_id") REFERENCES "oportunidade"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_parcela_id_fkey" FOREIGN KEY ("parcela_id") REFERENCES "parcela"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_recorrencia_id_fkey" FOREIGN KEY ("recorrencia_id") REFERENCES "recorrencia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_estorno_de_id_fkey" FOREIGN KEY ("estorno_de_id") REFERENCES "lancamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lancamento" ADD CONSTRAINT "lancamento_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recorrencia" ADD CONSTRAINT "recorrencia_responsavel_id_fkey" FOREIGN KEY ("responsavel_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parcela" ADD CONSTRAINT "parcela_oportunidade_id_fkey" FOREIGN KEY ("oportunidade_id") REFERENCES "oportunidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato" ADD CONSTRAINT "contrato_oportunidade_id_fkey" FOREIGN KEY ("oportunidade_id") REFERENCES "oportunidade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato" ADD CONSTRAINT "contrato_caneta_id_fkey" FOREIGN KEY ("caneta_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato" ADD CONSTRAINT "contrato_criado_por_id_fkey" FOREIGN KEY ("criado_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_versao" ADD CONSTRAINT "contrato_versao_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_versao" ADD CONSTRAINT "contrato_versao_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_revisao" ADD CONSTRAINT "contrato_revisao_contrato_id_fkey" FOREIGN KEY ("contrato_id") REFERENCES "contrato"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_revisao" ADD CONSTRAINT "contrato_revisao_pedido_por_id_fkey" FOREIGN KEY ("pedido_por_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contrato_revisao" ADD CONSTRAINT "contrato_revisao_respondido_por_id_fkey" FOREIGN KEY ("respondido_por_id") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------- dados iniciais
-- ADM-FIN (estrutura inicial, 20261105120000_gg_equipe) passa a dar acesso ao Financeiro e aos Contratos.
UPDATE "area_org" SET "eh_adm_fin" = true WHERE "id" = 'org_admfin';

-- Config única com a chance padrão de fechar por fase do quadro de Vendas (editável na tela).
INSERT INTO "config_financeira" ("id", "chance_por_fase", "atualizado_em") VALUES
  ('unica', '{"primeiro_contato":10,"reuniao_diagnostica":20,"reuniao_intermediaria":30,"montando_proposta":40,"reuniao_proposta":50,"em_negociacao":65,"proposta":70,"montando_contrato":90}', now())
ON CONFLICT ("id") DO NOTHING;
