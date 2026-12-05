# Changelog

All notable changes to DeskOps are documented in this file using [Conventional Commits](https://www.conventionalcommits.org/) and Semantic Versioning.

## [1.0.0] - 2026-12-05
### Added
- Multi-tenant PostgreSQL + Prisma schema (`organisations`, `properties`, `units`, `users`, `tickets`, `ticket_events`, `comments`, `attachments`, `watchers`, `notifications`) with composite tenant indexes.
- JWT authentication, `resolveTenant` isolation middleware, and RBAC permission enforcement (`NFR-01`, `NFR-02`).
- Strict `TicketStateMachine` with configurable reopen window and atomic assignment concurrency locking verified under 20 parallel requests (`FR-1.02`, `AC-1.2`).
- Public and internal staff comments with server-side resident filtering (`FR-1.07`).
- Change Request CR-1 duplicate ticket merge endpoint and Admin UI modal (`AC-1.4`).
- Harrowfield Homes Trust client rule (`FR-1.08`, `AC-1.5`): auto-escalation of damp/gas/electrical hazards to `URGENT` and `HAZARD` technician skill gate before `IN_PROGRESS`.
- S3/R2 presigned attachment upload flow, idempotent BullMQ thumbnail worker with graceful shutdown & DLQ replay, and `/health` + `/ready` probes (`FR-1.04`, `NFR-06`).
- Authenticated Socket.io real-time updates with staff-isolated rooms (`FR-1.06`).
- Admin Analytics Summary, Audit Trail (`NFR-09`), and Dead-Letter Queue (`NFR-06`) UI views.
- Zod request validation, cursor pagination, `Idempotency-Key` support, OpenAPI `/docs`, Helmet, rate limiting, Pino structured JSON logs with `X-Request-Id`, Sentry integration, Gitleaks CI secret scanning, 37 automated Vitest tests (70.81% service coverage), and Playwright E2E journey test.
