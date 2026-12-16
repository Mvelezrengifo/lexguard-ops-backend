import "dotenv/config";
import Fastify from "fastify";
import { Queue } from "bullmq";
import { redis } from "@lexguard/shared";
import { prisma } from "@lexguard/database";

import { tenantRoutes } from './modules/cartera/tenant.routes.js';
import { debtorRoutes } from './modules/cartera/debtor.routes.js';
import { invoiceRoutes } from './modules/cartera/invoice.routes.js';

const app = Fastify({ logger: true });

const caseQueue = new Queue("case-processing", {
  connection: redis,
});

app.get("/health", async () => ({
  status: "ok",
  service: "api",
  timestamp: new Date().toISOString(),
}));

app.get("/health/db", async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    return { status: "ok", database: "connected", redis: "connected" };
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    return { status: "error", database: "disconnected", error: err.message };
  }
});

app.post("/jobs/case", async (request) => {
  const job = await caseQueue.add("process-case", {
    caseId: `case-${Date.now()}`,
    data: request.body,
  });

  return {
    jobId: job.id,
    status: "queued",
  };
});

const start = async () => {
  const port = Number(process.env.PORT ?? 3000);
  try {
    await app.register(tenantRoutes, { prefix: '/api/v1/tenants' });
    await app.register(debtorRoutes, { prefix: '/api/v1/debtors' });
    await app.register(invoiceRoutes, { prefix: '/api/v1/invoices' });

    await app.listen({ port, host: "0.0.0.0" });
    app.log.info(`[API] Servidor corriendo en http://127.0.0.1:${port}`);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    app.log.error(error.message);
    process.exit(1);
  }
};

const shutdown = async (signal: string) => {
  app.log.info(`${signal} received, shutting down`);
  await caseQueue.close();
  await app.close();
  await prisma.$disconnect();

  if (redis && typeof redis.disconnect === 'function') {
    redis.disconnect();
  }

  process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void start();
