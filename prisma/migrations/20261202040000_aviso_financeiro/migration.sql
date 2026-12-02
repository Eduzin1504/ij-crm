-- ADM-FIN: lembretes do financeiro (parcela a vencer/atrasada, gasto recorrente). Aditiva.
ALTER TYPE "TipoAviso" ADD VALUE IF NOT EXISTS 'FINANCEIRO';
