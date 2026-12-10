# DeskOps Phase 2: Master Task Allocation & Solo Execution Roadmap

**Document Identifier:** `LV-WD-DESKOPS-P2 v1.0`  
**Phase:** Phase 2 — SLA Engine, Fake Clock, Routing & Escalation (`v2.0.0`)  
**Timeline:** 7 December 2026 – 8 January 2027 (4 Weeks)  
**Repository:** [https://github.com/rushdv/deskops](https://github.com/rushdv/deskops)  
**Solo Delivery Owner:** Md. Shihab Shahriar

> [!NOTE]
> **Ownership Policy (Solo Delivery):** Per `DESKOPS-TDD-P1 §16.1` (*"An intern working alone delivers the Phase with Docker and CI"*), all 5 Phase 2 product modules and all 5 platform responsibilities are consolidated under **Md. Shihab Shahriar** and tracked as discrete module + platform cards on the project board so ownership and demo traceability remain 1:1.

---

## 1. Module & Platform Ownership Matrix (Board Mapping)

| Track | Product Module Owned (Schema → API → UI → Tests) | Paired Platform Responsibility | Primary Owner | Week 1 Board Status |
| :---: | :--- | :--- | :--- | :---: |
| **Track 1** | **Module 1: Business Calendars & Deterministic Fake Clock** (`FR-2.01`, `FR-2.03`) | **Platform 1: Database Schema, Prisma Migrations & Seed Data** (Phase 2 models + Amberline demo org/branches) | Md. Shihab Shahriar | 🟡 Designed (`DESKOPS-TDD-P2-v1.0`) — Builds Week 2 |
| **Track 2** | **Module 2: Dual-Mode SLA Engine & Pause/Resume** (`FR-2.02`, `FR-2.04`) | **Platform 2: Security Hardening & OWASP ZAP** (Fake Clock prod guard, RBAC, ZAP baseline scan) | Md. Shihab Shahriar | 🟡 Designed — Builds Week 2 |
| **Track 3** | **Module 3: Declarative JSON Routing & Amberline Closed-Branch Rule** (`FR-2.05`, `FR-2.06`) | **Platform 3: Async BullMQ Queues, Retries & DLQ Reliability** (`slaClockQueue`, `slaBreachSweepQueue`, `routingQueue`, `escalationQueue`) | Md. Shihab Shahriar | 🟡 Designed — Builds Week 3 |
| **Track 4** | **Module 4: SLA Warning/Breach Escalation & Real-Time Alerts** (`FR-2.07`) | **Platform 4: Load Testing (`k6` p95 < 300ms @ 50 VUs) & Pino/Sentry Observability** | Md. Shihab Shahriar | ⚪ Scheduled Week 3–4 |
| **Track 5** | **Module 5: SLA Analytics, Admin Config UI & Change Request CR-2** (`FR-2.08`) | **Platform 5: Docker Compose, GitHub Actions CI/CD, Render Deploy & Release Docs** | Md. Shihab Shahriar | 🟢 Week 1 Docs & `v1.0.0` Fixes Done |

---

## 2. Four-Week Sprint Schedule

| Week | Dates | Goals & Deliverables | Exit Gate |
| :--- | :--- | :--- | :--- |
| **Week 1** | **7 Dec – 13 Dec 2026** | • Write `DESKOPS-TDD-P2-v1.0` (`FR-2.01`–`FR-2.08`, NFRs, ACs, SLA model, BullMQ job list, Routing JSON schema)<br>• Fix `v1.0.0` carry-over known issues (`queues.ts`, `admin.service.ts`, `health.controller.ts`, `docker-compose.yml`)<br>• Create `v2.0.0` draft release notes & ADR-0003<br>• Review **Team No 7** repository (Weeks 1–2) | Mentor approval of `DESKOPS-TDD-P2-v1.0`; clean `typecheck`, `build`, `test`, `docker compose config`; Week 1 update sent by 13 Dec. |
| **Week 2** | **14 Dec – 20 Dec 2026** | • Prisma migration for `BusinessCalendar`, `BusinessHoliday`, `SlaPolicy`, `TicketSla`, `TechnicianTeam`, `RoutingRule`, `Property.operationalStatus`<br>• Implement `ClockProvider` (`SystemClock` + `FakeClock` + `/api/v1/admin/clock/*`)<br>• Implement `BusinessCalendar` CRUD & `BUSINESS_HOURS` vs `CALENDAR_DAYS` calculator<br>• Seed Amberline Civic Library Group sample data (open + closed branches) | Fake Clock unit/API tests (`AC-2.1`, `AC-2.6`) green; Team No 7 Week 2 review complete. |
| **Week 3** | **21 Dec – 27 Dec 2026** | • Implement `RoutingRule` Zod validator, evaluator & dry-run endpoint (`FR-2.05`, `FR-2.06`)<br>• Wire `TicketSla` auto-attach + `ON_HOLD` pause/resume into `TicketService` (`FR-2.04`)<br>• Implement BullMQ `slaClockQueue`, `slaBreachSweepQueue`, `escalationQueue` workers + Socket.io SLA alerts (`FR-2.07`)<br>• Build Admin UI tabs for SLA Policies, Calendars, Teams, Routing JSON & Fake Clock toolbar (`FR-2.08`) | All `AC-2.1`–`AC-2.5` integration tests passing; staging deployed on Render. |
| **Week 4** | **28 Dec 2026 – 8 Jan 2027** | • Deliver Phase 2 Change Request (`CR-2`) + impact estimate<br>• Run `k6` load test (`p95 < 300ms` @ 50 VUs), OWASP ZAP scan, Lighthouse $\ge 90$, Playwright E2E<br>• Finalize `docs/release-notes.md` (`v2.0.0`), runbook updates, and solo contribution statement<br>• Tag `v2.0.0` on `main` & submit final package | All release gates green; live demo & viva ready. |

---

## 3. GitHub Projects Board Columns (Recommended Layout)
- **Backlog (Phase 2):** Track 1–5 cards with `FR-2.xx` and `Platform` labels.
- **In Progress (Current Week):** Active Week 1 cards.
- **In Review / Mentor Approval:** `DESKOPS-TDD-P2-v1.0` (SLA model, job list, routing rule JSON).
- **Done:** `v1.0.0` carry-over known issue fixes, ADR-0003, `v2.0.0` release notes draft, Phase 2 solo roadmap.
