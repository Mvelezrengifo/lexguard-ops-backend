import { Queue } from "bullmq";
import { redis } from "@lexguard/shared";

export const CARTERA_QUEUE_NAME = "cartera-processing";

export const CARTERA_JOBS = {
  EVALUATE_OVERDUE_INVOICES: "evaluate-overdue-invoices",
  AUDIT_INVOICE_EVENT: "audit-invoice-event",
} as const;

export interface EvaluateOverdueJobData {
  tenantId?: string;
  referenceDate?: string;
  triggeredBy?: string;
}

export interface AuditInvoiceEventJobData {
  tenantId: string;
  invoiceId: string;
  invoiceNumber: string;
  action: string;
  actorId?: string | null;
  metadata?: Record<string, unknown>;
}

export const carteraQueue = new Queue(CARTERA_QUEUE_NAME, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1500,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});