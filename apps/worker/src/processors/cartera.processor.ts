import { Job } from "bullmq";
import { prisma } from "@lexguard/database";
import {
  CARTERA_JOBS,
  type EvaluateOverdueJobData,
  type AuditInvoiceEventJobData,
} from "../queues/cartera.queue.js";

export async function processCarteraJob(job: Job) {
  switch (job.name) {
    case CARTERA_JOBS.EVALUATE_OVERDUE_INVOICES: {
      const data = (job.data ?? {}) as EvaluateOverdueJobData;
      const cutoffDate = data.referenceDate ? new Date(data.referenceDate) : new Date();

      const whereClause = {
        status: "PENDING" as const,
        dueDate: { lt: cutoffDate },
        ...(data.tenantId ? { tenantId: data.tenantId } : {}),
      };

      const overdueCandidates = await prisma.invoice.findMany({
        where: whereClause,
        select: {
          id: true,
          tenantId: true,
          invoiceNumber: true,
          amount: true,
          dueDate: true,
        },
      });

      if (overdueCandidates.length === 0) {
        return {
          processed: true,
          jobName: job.name,
          updatedCount: 0,
          evaluatedAt: cutoffDate.toISOString(),
        };
      }

      const updateResult = await prisma.invoice.updateMany({
        where: {
          id: { in: overdueCandidates.map((inv) => inv.id) },
        },
        data: {
          status: "OVERDUE",
        },
      });

      await prisma.auditLog.createMany({
        data: overdueCandidates.map((inv) => ({
          actorId: null,
          action: "INVOICE_MARKED_OVERDUE",
          entityType: "Invoice",
          entityId: inv.id,
          metadata: {
            tenantId: inv.tenantId,
            invoiceNumber: inv.invoiceNumber,
            amount: inv.amount.toString(),
            dueDate: inv.dueDate.toISOString(),
            jobId: job.id ?? null,
            triggeredBy: data.triggeredBy ?? "worker",
          },
        })),
      });

      return {
        processed: true,
        jobName: job.name,
        updatedCount: updateResult.count,
        invoiceNumbers: overdueCandidates.map((inv) => inv.invoiceNumber),
        evaluatedAt: cutoffDate.toISOString(),
      };
    }

    case CARTERA_JOBS.AUDIT_INVOICE_EVENT: {
      const data = job.data as AuditInvoiceEventJobData;

      const logEntry = await prisma.auditLog.create({
        data: {
          actorId: data.actorId ?? null,
          action: data.action,
          entityType: "Invoice",
          entityId: data.invoiceId,
          metadata: {
            tenantId: data.tenantId,
            invoiceNumber: data.invoiceNumber,
            ...(data.metadata ?? {}),
            jobId: job.id ?? null,
          },
        },
      });

      return {
        processed: true,
        jobName: job.name,
        auditLogId: logEntry.id,
        entityId: data.invoiceId,
      };
    }

    default: {
      throw new Error(`Unsupported job name in cartera queue: ${job.name}`);
    }
  }
}