import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { Queue } from "bullmq";
import { prisma } from "@lexguard/database";
import { redis } from "@lexguard/shared";
import { createInvoiceSchema, updateInvoiceSchema } from "./cartera.schemas.js";

const CARTERA_QUEUE_NAME = "cartera-processing";

const carteraQueue = new Queue(CARTERA_QUEUE_NAME, {
  connection: redis,
});

export async function invoiceRoutes(fastify: FastifyInstance) {
  // 1. CREAR Factura + encolar auditoría en segundo plano
  fastify.post("/", { schema: createInvoiceSchema }, async (request: FastifyRequest, reply: FastifyReply) => {
    const newInvoice = await prisma.invoice.create({ data: request.body as any });

    const auditJob = await carteraQueue.add("audit-invoice-event", {
      tenantId: newInvoice.tenantId,
      invoiceId: newInvoice.id,
      invoiceNumber: newInvoice.invoiceNumber,
      action: "INVOICE_CREATED",
      metadata: {
        amount: newInvoice.amount.toString(),
        currency: newInvoice.currency,
        dueDate: newInvoice.dueDate.toISOString(),
        status: newInvoice.status,
      },
    });

    return reply.code(201).send({
      success: true,
      data: newInvoice,
      queuedJobId: auditJob.id,
    });
  });

  // 2. LISTAR Facturas (filtradas por tenant o deudor)
  fastify.get("/", async (_request: FastifyRequest, reply: FastifyReply) => {
    const { tenantId, debtorId } = _request.query as { tenantId?: string; debtorId?: string };
    const where: Record<string, string> = {};
    if (tenantId) where.tenantId = tenantId;
    if (debtorId) where.debtorId = debtorId;

    const invoices = await prisma.invoice.findMany({
      where,
      orderBy: { dueDate: "asc" },
      include: { debtor: { select: { fullName: true, identification: true } } },
    });
    return reply.send({ success: true, data: invoices });
  });

  // 3. ACTUALIZAR Factura (Ej: marcar como PAGADA o PROMETIDA) + auditar cambio
  fastify.put("/:id", { schema: updateInvoiceSchema }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    try {
      const updated = await prisma.invoice.update({ where: { id }, data: request.body as any });

      await carteraQueue.add("audit-invoice-event", {
        tenantId: updated.tenantId,
        invoiceId: updated.id,
        invoiceNumber: updated.invoiceNumber,
        action: "INVOICE_UPDATED",
        metadata: {
          status: updated.status,
          promiseDate: updated.promiseDate ? updated.promiseDate.toISOString() : null,
          lastContactAt: updated.lastContactAt ? updated.lastContactAt.toISOString() : null,
        },
      });

      return reply.send({ success: true, data: updated });
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err.code === "P2025") return reply.code(404).send({ success: false, error: "Factura no encontrada" });
      throw error;
    }
  });

  // 4. ENCOLAR evaluación de facturas vencidas (por tenantId opcional en body)
  fastify.post("/evaluate-overdue", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = (request.body ?? {}) as { tenantId?: string; referenceDate?: string };
    const job = await carteraQueue.add("evaluate-overdue-invoices", {
      tenantId: body.tenantId,
      referenceDate: body.referenceDate,
      triggeredBy: "api:/api/v1/invoices/evaluate-overdue",
    });

    return reply.code(202).send({
      success: true,
      jobId: job.id,
      status: "queued",
    });
  });
}