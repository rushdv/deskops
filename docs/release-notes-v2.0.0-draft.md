# DeskOps Phase 2 Release Notes (Draft) — `v2.0.0`

**Release Tag (Target):** `v2.0.0`  
**Phase Period:** 7 December 2026 – 8 January 2027  
**Owner (Solo Delivery):** Md. Shihab Shahriar  
**Baseline Release:** [`v1.0.0` (Phase 1 Ticketing Core)](./release-notes.md)  
**Design Specification:** [`docs/technical-design-phase2.md`](./technical-design-phase2.md) (`DESKOPS-TDD-P2-v1.0`)

---

## 1. Known Issues Carried Over from `v1.0.0` — Fixed in Week 1

During the Phase 1 release (`v1.0.0`) handover and Week 1 audit, four operational/correctness carry-over issues were identified, resolved, and verified:

| ID | Carry-Over Issue (`v1.0.0`) | Root Cause & Fix Applied | Files Updated | Status |
| :--- | :--- | :--- | :--- | :---: |
| **KI-1.1** | **BullMQ `ECONNREFUSED` stderr noise & unhandled queue errors when Redis is offline** | `thumbnailQueue` and `emailQueue` lacked `.on('error')` listeners and attempted `.add()` unconditionally during `NODE_ENV=test` when Redis was not running. Attached queue error handlers, short-circuited offline test enqueue calls cleanly, and added required `organisationId` to `enqueueEmailJob` payloads. | [`server/src/lib/queues.ts`](../server/src/lib/queues.ts) | ✅ Fixed & Verified |
| **KI-1.2** | **DLQ tenant filter allowed unscoped jobs & leaked timeout timers** | `AdminService.listDeadLetterJobs()` matched `!data.organisationId`, `replayDeadLetterJob()` allowed replay when `data.organisationId` was missing, and the `1200ms` race timeout was not cleared in `finally`. Tightened strict `data.organisationId === tenant.organisationId` filtering, added `clearTimeout` cleanup, and added offline test short-circuit. | [`server/src/services/admin.service.ts`](../server/src/services/admin.service.ts), [`server/tests/rbacAndOps.test.ts`](../server/tests/rbacAndOps.test.ts) | ✅ Fixed & Verified |
| **KI-1.3** | **`/ready` probe timer leak on Redis ping race** | `getReady` created a `1000ms` `setTimeout` inside `Promise.race` without clearing it when `redis.ping()` resolved or errored early. Wrapped timer cleanup in `finally` and short-circuited offline test pings cleanly. | [`server/src/controllers/health.controller.ts`](../server/src/controllers/health.controller.ts) | ✅ Fixed & Verified |
| **KI-1.4** | **Local `docker-compose.yml` missing `redis` service & server env defaults** | `docker-compose.yml` started `postgres`, `server`, and `client` without a `redis` container or `REDIS_URL`, causing BullMQ/readiness checks in local Docker stacks to run degraded. Added `redis:7-alpine` with healthcheck and wired `REDIS_URL` + JWT defaults into `server`. | [`docker-compose.yml`](../docker-compose.yml) | ✅ Fixed & Validated (`docker compose config`) |

> **Operational Notes Retained from `v1.0.0`:**
> - **Render Free-Tier Cold Start:** On the Render free tier, `deskops-api` still spins down after 15 minutes of inactivity (~40–50s initial wake-up).
> - **Stale Phase 1 `TBD` Entries Cleaned:** [`docs/technical-design.md`](./technical-design.md) has been updated to reconcile shipped `v1.0.0` values (`FR-1.08` Harrowfield Homes Trust rule, `reopenWindowHours = 24`, `10 MB` attachment limit).

---

## 2. Phase 2 Scope & Planned Stories (`FR-2.01` – `FR-2.08`)

- [ ] **FR-2.01 Business Calendars & Holidays:** Tenant working-hours schedules (timezone, Mon–Sun shifts, holidays).
- [ ] **FR-2.02 SLA Policies & Targets:** Priority/category SLA targets with `BUSINESS_HOURS` and `CALENDAR_DAYS` clock modes.
- [ ] **FR-2.03 Deterministic Fake Clock:** `ClockProvider` abstraction + dev/test `/api/v1/admin/clock/*` endpoints (disabled in production).
- [ ] **FR-2.04 SLA Lifecycle & ON_HOLD Pause/Resume:** Automatic SLA tracking, first-response tracking, and active-clock pause adjustments.
- [ ] **FR-2.05 Declarative JSON Routing Engine:** Zod-validated ordered routing rules (`ASSIGN_TEAM`, `ASSIGN_LEAST_LOADED_TECH`, `SET_SLA_CLOCK_MODE`, `SET_PRIORITY`).
- [ ] **FR-2.06 Client-Specific Rule (Amberline Civic Library Group):** Closed branches route to `closed-branch` team and measure SLA targets in **calendar days**; open branches keep **business hours**.
- [ ] **FR-2.07 SLA Warning, Breach & Escalation Workers:** BullMQ delayed + sweep jobs, `TicketEvent` audit trail, and Socket.io live alerts.
- [ ] **FR-2.08 SLA Compliance Dashboard & Admin Config UI:** UI for calendars, policies, routing rule JSON editor/dry-run, and SLA compliance charts.

---

## 3. Change Request (`CR-2`) — Week 4 Placeholder
- *Pending client issuance in Week 4 (28 Dec 2026 – 8 Jan 2027).* Impact estimate and outcome will be recorded here upon delivery.

---

## 4. Quality & Verification Gates (Target for `v2.0.0`)

| Gate | Target | Current Status (Week 1) |
| :--- | :--- | :--- |
| **Backend Typecheck & Build** | Zero TS errors | ✅ Passing |
| **Frontend Typecheck & Build** | Zero TS errors | ✅ Passing |
| **Automated Test Suite** | ≥ 70% service coverage + Fake Clock ACs | ⏳ Baseline 40/40 passing (Phase 2 suite starts Week 2) |
| **Performance Load Test (`k6`)** | p95 < 300 ms @ 50 VUs (`NFR-2.02`) | ⏳ Scheduled Week 4 |
| **Security Scan (OWASP ZAP)** | 0 High/Critical alerts (`NFR-2.03`) | ⏳ Scheduled Week 4 |
| **Docker Compose Validation** | `docker compose config` clean | ✅ Passing (Postgres 16 + Redis 7 + Server + Client) |
