# DeskOps Phase 1 Release Notes — `v1.0.0` (D-1.7)

**Release Tag:** `v1.0.0`  
**Release Date:** 5 December 2026  
**Programme:** LogicVeda Technologies — Batch 1.1 (Team 6)  
**Client Model:** Greenfield Facilities (Base) + Harrowfield Homes Trust (Assigned Client Rule)  
**Production Frontend URL:** https://deskops-client.onrender.com  
**Production API URL:** https://deskops-api-chcg.onrender.com  
**Live OpenAPI Docs:** https://deskops-api-chcg.onrender.com/docs

---

## 1. Stories & Capabilities Delivered
- **FR-1.01 Multi-Tenant Organisation Model:** Strict `organisationId` isolation across Organisations, Properties, Units, Residents, Technicians (with skills & coverage), Tickets, Events, Comments, Attachments, and Watchers.
- **FR-1.02 & FR-1.03 Ticket Lifecycle & Immutable Timeline:** Strict server-side state machine (`NEW → TRIAGED → ASSIGNED → IN_PROGRESS ↔ ON_HOLD → RESOLVED → CLOSED`) with configurable `reopenWindowHours` and append-only `TicketEvent` audit trail.
- **FR-1.04 Attachments & Thumbnail Worker:** S3/R2 presigned upload workflow with server-side type/size validation and an idempotent BullMQ `thumbnailQueue` worker (`server/src/workers/thumbnail.worker.ts`) supporting exponential backoff, graceful shutdown, and DLQ inspection/replay.
- **FR-1.06 Real-Time Updates:** Authenticated Socket.io server with tenant rooms (`tenant:<orgId>`) and staff-only rooms (`tenant:<orgId>:staff`) so residents never receive internal comments; live UI refresh without page reload.
- **FR-1.07 Public & Internal Comments:** Server-enforced visibility filtering (`PUBLIC` vs `INTERNAL`) with `COMMENT_ADDED` audit events.
- **FR-1.08 Client-Specific Rule (Harrowfield Homes Trust):** Any ticket for `damp`, `gas`, or `electrical` hazards is automatically escalated to `URGENT` priority and **cannot transition to `IN_PROGRESS`** unless assigned to a technician carrying the `HAZARD` skill (`422 ERR_HAZARD_SKILL_REQUIRED`).
- **NFRs Delivered:** Zod validation, cursor pagination, `Idempotency-Key` deduplication, OpenAPI `/docs`, Helmet + rate limiting + Gitleaks secret scanning, Pino structured JSON logs with `X-Request-Id`, Sentry hooks (frontend & backend), `/health` & `/ready` probes, Admin Audit Log & DLQ UI, and $\ge 70\%$ service test coverage.

---

## 2. Change Request CR-1: Impact Estimate & Outcome (AC-1.4)
- **Requirement:** Merge duplicate tickets: close the duplicate, move its comments and watchers to the original, and preserve an auditable record.
- **Impact Estimate:** See detailed estimate in [`docs/cr-1-impact.md`](./cr-1-impact.md) — affected `ticket.service.ts`, `ticket.controller.ts`, `ticket.routes.ts`, and `App.tsx`; low regression risk due to atomic `prisma.$transaction` isolation and watcher deduplication.
- **Outcome:** Delivered at `POST /api/v1/tickets/:id/merge` + Admin UI modal (`Merge Duplicate (CR-1)`), verified by 4 automated integration tests in `server/tests/ticketMerge.test.ts` including cross-tenant rejection (`404`) and watcher/comment preservation.

---

## 3. Sample Test Logins (Labelled Seed Data — D-1.2)
All sample accounts use password **`Password123!`**:

| Role | Email | Purpose |
| :--- | :--- | :--- |
| **Organisation Admin** | `admin@greenfield.com` | Triage, assign, merge duplicates (CR-1), view Analytics, Audit Log & DLQ |
| **Technician (HAZARD Certified)** | `tech@greenfield.com` | Allowed to start `IN_PROGRESS` on damp/gas/electrical hazard tickets |
| **Technician (General / Non-Hazard)** | `tech2@greenfield.com` | Blocked with `422 ERR_HAZARD_SKILL_REQUIRED` on hazard tickets (AC-1.5 demo) |
| **Resident** | `resident@greenfield.com` | Submit maintenance tickets, upload attachments, post public comments, close/reopen |

---

## 4. Known Issues & Follow-Ups
- **Inbound Email Webhook (`FR-1.05`):** Assigned to Developer B (`feat/email-webhook`) for final PR merge prior to final tag submission.
- **Redis Offline Fallback:** In local environments without Redis running, `/ready` reports `redis: "down"` while core HTTP APIs remain available and DLQ panel gracefully reports broker offline status.
- **Lighthouse Report (`D-1.6`):** To be captured against the live Render Production URL immediately after deployment and attached to `docs/lighthouse-report.md`.
