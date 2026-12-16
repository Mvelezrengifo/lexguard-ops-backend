import { z } from 'zod';

// --- TENANT SCHEMAS ---
export const createTenantSchema = {
  body: z.object({
    name: z.string().min(2, { message: 'El nombre del tenant es obligatorio' }),
    domain: z.string().email({ message: 'El dominio debe tener un formato válido' }).optional(),
  }),
};

export const updateTenantSchema = {
  params: z.object({
    id: z.string().min(1, { message: 'El ID es obligatorio' })
  }),
  body: z.object({
    name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres' }).optional(),
    domain: z.string().email({ message: 'El dominio debe tener un formato válido' }).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
};

// --- DEBTOR SCHEMAS ---
export const createDebtorSchema = {
  body: z.object({
    tenantId: z.string().min(1, { message: 'El tenantId es obligatorio' }),
    fullName: z.string().min(2, { message: 'El nombre completo es obligatorio' }),
    identification: z.string().optional().nullable(),
    email: z.string().email({ message: 'Email inválido' }).optional().nullable(),
    phone: z.string().optional().nullable(),
  }),
};

export const updateDebtorSchema = {
  params: z.object({
    id: z.string().min(1, { message: 'El ID es obligatorio' })
  }),
  body: z.object({
    fullName: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres' }).optional(),
    identification: z.string().optional().nullable(),
    email: z.string().email({ message: 'Email inválido' }).optional().nullable(),
    phone: z.string().optional().nullable(),
    isActive: z.boolean().optional(),
  }),
};

// --- INVOICE SCHEMAS ---
export const createInvoiceSchema = {
  body: z.object({
    tenantId: z.string().min(1, { message: 'El tenantId es obligatorio' }),
    debtorId: z.string().min(1, { message: 'El debtorId es obligatorio' }),
    invoiceNumber: z.string().min(1, { message: 'El número de factura es obligatorio' }),
    amount: z.number().positive({ message: 'El monto debe ser mayor a 0' }),
    currency: z.string().default('USD'),
    dueDate: z.string().datetime({ message: 'La fecha de vencimiento debe ser ISO 8601' }),
  }),
};

export const updateInvoiceSchema = {
  params: z.object({
    id: z.string().min(1, { message: 'El ID es obligatorio' })
  }),
  body: z.object({
    status: z.enum(['PENDING', 'OVERDUE', 'PROMISED', 'PAID', 'DISPUTED']).optional(),
    promiseDate: z.string().datetime({ message: 'Fecha inválida' }).optional().nullable(),
    lastContactAt: z.string().datetime({ message: 'Fecha inválida' }).optional().nullable(),
  }),
};
