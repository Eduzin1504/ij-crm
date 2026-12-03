import "@testing-library/jest-dom/vitest";
import { urlDeTeste } from "./db";

// Qualquer módulo que importe `@/lib/db` dentro de um teste fala com o schema de teste.
process.env.DATABASE_URL = urlDeTeste();

// Teste nunca manda email de verdade: mesmo com SMTP no ambiente de quem roda, aqui fica desligado.
// (Os testes de email passam `env` e transporte falsos.)
delete process.env.SMTP_HOST;
