import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '@lexguard/database';
import { createTenantSchema, updateTenantSchema } from './cartera.schemas.js';

export async function tenantRoutes(fastify: FastifyInstance) {
  // 1. CREAR Tenant
  fastify.post(
    '/',
    { schema: createTenantSchema },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { name, domain } = request.body as { name: string; domain?: string };

      const newTenant = await prisma.tenant.create({
        data: {
          name,
          domain: domain ?? null
        },
      });

      return reply.code(201).send({
        success: true,
        data: newTenant,
      });
    }
  );

  // 2. LISTAR Tenants
  fastify.get('/', async (_request: FastifyRequest, reply: FastifyReply) => {
    const tenants = await prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        domain: true,
        isActive: true,
        createdAt: true,
      },
    });

    return reply.send({ success: true, data: tenants });
  });

  // 3. ACTUALIZAR Tenant
  fastify.put(
    '/:id',
    { schema: updateTenantSchema },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { id } = request.params as { id: string };
      const { name, domain, isActive } = request.body as { name?: string; domain?: string | null; isActive?: boolean };

      try {
        const updatedTenant = await prisma.tenant.update({
          where: { id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(domain !== undefined ? { domain: domain ?? null } : {}),
            ...(isActive !== undefined ? { isActive } : {}),
          },
        });

        return reply.send({ success: true, data: updatedTenant });
      } catch (error: unknown) {
        const err = error as { code?: string };
        if (err.code === 'P2025') {
          return reply.code(404).send({ success: false, error: 'Tenant no encontrado' });
        }
        throw error;
      }
    }
  );
}