LexGuard Ops

Backend multi-tenant para gestionar casos legales y cobrar cartera vencida, con procesamiento asíncrono y trazabilidad de auditoría. 

El problema

Un equipo legal y de cobranza necesita saber qué facturas vencieron, en qué estado va cada caso y qué cambió. LexGuard Ops separa las peticiones de los usuarios del trabajo en segundo plano, para que la API no cargue con los procesos de cartera y casos.

Qué demuestra este proyecto
Capacidad	Implementación
Arquitectura multi-tenant	Una misma plataforma para múltiples organizaciones
Procesamiento orientado a eventos	Colas BullMQ sobre Redis, consumidas por un worker independiente
Validación en la frontera	Esquemas Zod en la API
Auditoría	Registro inmutable de eventos (AuditLog)
Código modular	Monorepo con npm workspaces: API, worker y base de datos separados
Arquitectura
CRUD síncrono
Encola trabajos
PENDING → OVERDUE
AuditLog
Cliente REST
@lexguard/api Fastify v5 + Zod
PostgreSQL @lexguard/database · Prisma
Redis / BullMQ cartera-processing · case-processing
@lexguard/worker
Flujo destacado: detección de cartera vencida
La API encola un trabajo en cartera-processing.
El worker lo consume fuera del ciclo de la petición HTTP.
Evalúa las facturas y cambia las vencidas de PENDING a OVERDUE.
Deja constancia en AuditLog.

Alcance
El foco actual es el backend: API y workers asíncronos, diseñados con criterios de producción. El frontend (apps/web) está reservado para una fase futura.
Autor

Mauricio Vélez Rengifo · Ingeniero de Datos Senior · Disponible para trabajo remoto

