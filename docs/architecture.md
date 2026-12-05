# Architecture

## Runtime topology
React SPA (static Nginx in the container image) -> Express API -> MongoDB 7 replica set. Redis is provisioned for future distributed jobs/cache; the current login rate limiter is process-local, not Redis-backed. The API is layered into route, controller, service and repository boundaries. Shared Zod contracts live in `packages/shared`.

## Tenant isolation
Every tenant-owned collection carries `organizationId`; services take the organization identifier from the authenticated principal, never from request payloads. Compound indexes begin with organizationId for tenant lookups. Never expose unscoped repository methods to request handlers.

## Data and scale
Journal lines are stored separately from journal headers to support aggregation. Current report endpoints aggregate tenant-filtered journal lines and resolve account metadata. For horizontal scale, shard tenant data by `{ organizationId, date }` where date is part of the access pattern; choose a shard key after measuring tenant skew and cross-tenant administrative workloads. Add MongoDB read replicas for read-heavy reports, using primary reads for transactions and read-after-write paths. Move report exports, recurring billing and bank imports to durable queues (for example BullMQ on Redis) with idempotent workers and retry/dead-letter handling.

## Production hardening
Use TLS, managed secrets, encrypted backups, restore tests, centralized metrics/traces, alerting, WAF, per-tenant quotas, security review, transactional append-only audit records, audit retention policies and operational runbooks. The sample uses one API process and a Redis connection; it is not a complete high-availability deployment.
