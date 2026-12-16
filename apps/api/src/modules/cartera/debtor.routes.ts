import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '@lexguard/database';
import { createDebtorSchema, updateDebtorSchema } from './cartera.schemas.js';

export async function debtorRoutes(fastify: FastifyInstance) {
  // 1. CREAR Deudor
  fastify.post('/', { schema: createDebtorSchema }, async (request: FastifyRequest, reply: FastifyReply) => {
    const newDebtor = await prisma.debtor.create({ data: request.body as any });
    return reply.code(201).send({ success: true, data: newDebtor });
  });

  // 2. LISTAR Deudores (opcionalmente filtrados por tenant)
  fastify.get('/', async (_request: FastifyRequest, reply: FastifyReply) => {
    const { tenantId } = _request.query as { tenantId?: string };
    const where = tenantId ? { tenantId, isActive: true } : { isActive: true };

    const debtors = await prisma.debtor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: { id: true, fullName: true, identification: true, email: true, phone: true, isActive: true, tenantId: true }
    });
    return reply.send({ success: true, data: debtors });
  });

  // 3. ACTUALIZAR Deudor (Incluye Soft Delete)
  fastify.put('/:id', { schema: updateDebtorSchema }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    try {
      const updated = await prisma.debtor.update({ where: { id }, data: request.body as any });
      return reply.send({ success: true, data: updated });
    } catch (error: unknown) {
      const err = error as { code?: string };
      if (err.code === 'P2025') return reply.code(404).send({ success: false, error: 'Deudor no encontrado' });
      throw error;
    }
  });
}