import "dotenv/config";
import { Worker, Job } from "bullmq";
import { redis } from "@lexguard/shared";
import { prisma } from "@lexguard/database";
import { CARTERA_QUEUE_NAME } from "./queues/cartera.queue.js";
import { processCarteraJob } from "./processors/cartera.processor.js";

console.log("[worker] started", {
  pid: process.pid,
  timestamp: new Date().toISOString(),
});

const caseWorker = new Worker(
  "case-processing",
  async (job: Job) => {
    console.log(`[worker:case-processing] processing job ${job.id} (${job.name})`, job.data);
    return {
      processed: true,
      queue: "case-processing",
      jobId: job.id,
      processedAt: new Date().toISOString(),
    };
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

const carteraWorker = new Worker(
  CARTERA_QUEUE_NAME,
  async (job: Job) => {
    console.log(`[worker:cartera] processing job ${job.id} (${job.name})`);
    return processCarteraJob(job);
  },
  {
    connection: redis,
    concurrency: 3,
  }
);

for (const w of [caseWorker, carteraWorker]) {
  w.on("completed", (job, result) => {
    console.log(`[worker] job ${job.id} (${job.name}) completed`, result);
  });

  w.on("failed", (job, err) => {
    console.error(`[worker] job ${job?.id} (${job?.name}) failed:`, err.message);
  });
}

const heartbeat = setInterval(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();
    console.log("[worker] heartbeat OK", { timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("[worker] heartbeat FAIL", { error: String(error) });
  }
}, 15_000);

const shutdown = async (signal: string) => {
  console.log(`[worker] ${signal} received, shutting down`);
  clearInterval(heartbeat);
  await Promise.all([caseWorker.close(), carteraWorker.close()]);
  await prisma.$disconnect();

  if (redis && typeof redis.disconnect === "function") {
    redis.disconnect();
  }

  process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));