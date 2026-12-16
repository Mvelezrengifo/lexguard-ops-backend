# LexGuard Ops — Multi-Tenant Legal & Collections Backend

Event-driven, multi-tenant backend architecture designed for legal case operations and accounts receivable (*cartera*) management. Built with **TypeScript**, **Fastify**, **BullMQ**, **Redis**, **PostgreSQL**, and **Prisma** inside an npm workspaces monorepo.

> **Project Scope Note:** This repository is structured and documented as a production-oriented **Backend & Asynchronous Workers** system. The frontend workspace (`apps/web`) is scaffolded as a placeholder for a future phase.

---

## Architecture Overview

```text
[Client / REST API]
        │
        ▼
  @lexguard/api  (Fastify v5 + Zod validation)
        │
        ├──► Synchronous CRUD ──► @lexguard/database (PostgreSQL + Prisma)
        │
        └──► Async Jobs ────────► Redis / BullMQ (cartera-processing, case-processing)
                                        │
                                        ▼
                                 @lexguard/worker
                                        │
                                        ├──► Overdue invoice evaluation (PENDING → OVERDUE)
                                        └──► Immutable audit trail (AuditLog)