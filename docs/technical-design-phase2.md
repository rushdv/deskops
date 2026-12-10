# DeskOps — Service Desk Platform with an SLA Engine
## Phase 2: SLA Engine, Automation & Routing — Technical Design Document

**Document Identifier:** `DESKOPS-TDD-P2-v1.0`  
**Document Status:** Submitted for Mentor Approval (Week 1 Deliverable — Due: 9 Dec 2026)  
**Version:** 1.0  
**Project:** DeskOps  
**Phase:** Phase 2 — SLA Engine, Fake Clock, Routing & Escalation  
**Owner (Solo Delivery):** Md. Shihab Shahriar (`rushdv/deskops`)  
**Target Release Version:** `v2.0.0`  
**Baseline Release:** [`v1.0.0` (Phase 1 Ticketing Core)](./release-notes.md)  

> [!IMPORTANT]
> **Requirements Traceability Notice:** The functional requirement breakdown (`FR-2.01`–`FR-2.08`), NFRs, and ACs below are structured from the Week 1 Phase 2 workspace deliverables, the Phase 1 Technical Design baseline (`DESKOPS-TDD-P1-v1.0`), and the assigned **Amberline Civic Library Group** client rule. Once the verbatim `LV-WD-DESKOPS-P2` brief PDF is cross-checked, any clause numbering or threshold adjustments will be reconciled in `v1.1` of this document before Week 2 implementation begins.

---

## 1. Document Control & Phase 2 Schedule

| Item | Details |
| :--- | :--- |
| **Document Title** | DeskOps Phase 2: SLA Engine, Fake Clock & Routing — Technical Design Document |
| **Baseline Reference** | [`docs/technical-design.md`](./technical-design.md) (`DESKOPS-TDD-P1-v1.0`) |
| **Phase Period** | 7 December 2026 to 8 January 2027 |
| **Solo Engineering Owner** | Md. Shihab Shahriar *(carrying all product modules & platform domains per `DESKOPS-TDD-P1 §16.1`)* |
| **Assigned Client (Phase 2)** | **Amberline Civic Library Group** (Nandini Rathore, Facilities Coordinator) |
| **Peer Code Review Assignment** | Weeks 1–2: Review **Team No 7** repository & PRs |

### 1.1 Phase 2 Weekly Execution Schedule

```mermaid
flowchart LR
    W1["Week 1 (7-13 Dec)<br/>Understand, Set Up & Divide<br/>(Design Doc + v1.0.0 Fixes)"] --> W2["Week 2 (14-20 Dec)<br/>Foundations & Fake Clock<br/>(Schema, Calendars, Clock API)"]
    W2 --> W3["Week 3 (21-27 Dec)<br/>Core Flows & Routing<br/>(SLA Engine, Routing JSON, Jobs)"]
    W3 --> W4["Week 4 (28 Dec-8 Jan)<br/>CR-2, Release & Submit<br/>(k6, ZAP, v2.0.0 Tag)"]
```

| Week | Window | Milestone Focus | Key Outputs |
| :--- | :--- | :--- | :--- |
| **Week 1** | 7 Dec – 13 Dec 2026 | Understand, Set Up and Divide | `DESKOPS-TDD-P2-v1.0` (SLA model, job list, routing rule JSON), `v1.0.0` known issue fixes, `v2.0.0` release notes draft, solo task roadmap. |
| **Week 2** | 14 Dec – 20 Dec 2026 | Foundations and Fake Clock | Prisma migrations for SLA & Routing, `ClockProvider` + Fake Clock endpoints, Business Calendar & Holiday CRUD, dual-mode SLA calculator unit tests. |
| **Week 3** | 21 Dec – 27 Dec 2026 | Core Flows and Routing | Declarative Routing Engine + Amberline closed-branch rule, BullMQ SLA breach/escalation workers, Socket.io SLA alerts, Admin SLA & Routing UI. |
| **Week 4** | 28 Dec – 8 Jan 2027 | Change Request, Release and Submit | Phase 2 Change Request (`CR-2`), k6 load test (`p95 < 300ms`), OWASP ZAP baseline scan, E2E suite, `v2.0.0` release & viva prep. |

---

## 2. Client Context & Assigned Phase 2 Rule

### 2.1 Assigned Client: Amberline Civic Library Group
- **Client Representative:** Nandini Rathore (Facilities Coordinator, Amberline Civic Library Group — simulated client)
- **Operational Requirement (Verbatim):**
  > *"When a branch is closed, repairs there cannot wait for business hours. Please route tickets from a closed branch to our closed-branch team, and measure their targets in calendar days. Open branches keep the business-hours rule."*

### 2.2 Architectural Implications of the Client Rule
1. **Branch Operational State on `Property`:** Every `Property` carries an `operationalStatus` (`OPEN` | `CLOSED`) and optional reference to a designated `closedBranchTeamId` and `businessCalendarId`.
2. **Routing Precedence:** When a ticket is created for a `Property` where `operationalStatus === 'CLOSED'`, the declarative Routing Engine matches the closed-branch rule and assigns the ticket (or routes its team queue) to the tenant's `closed-branch` `TechnicianTeam`.
3. **Dual-Mode SLA Clock:**
   - **Closed Branch (`CALENDAR_DAYS`):** First-response and resolution targets are calculated continuously in **calendar days** (24×7, ignoring business hours and branch holidays).
   - **Open Branch (`BUSINESS_HOURS`):** First-response and resolution targets advance **only during active working windows** defined by the branch's `BusinessCalendar` and `BusinessHoliday` records.
4. **Backwards Compatibility with Phase 1 (`FR-1.08`):** The Harrowfield Homes Trust `HAZARD` safety rule (`RuleInterceptor` — auto-escalating `damp`, `gas`, `electrical` hazards to `URGENT` and enforcing `TechTradeSkill.HAZARD` before `IN_PROGRESS`) remains active and composes cleanly alongside Phase 2 routing rules.

---

## 3. Phase 2 Requirements Traceability (`FR-2.01`–`FR-2.08`, `NFR`, `AC`)

### 3.1 Functional Requirements (`FR-2.01` to `FR-2.08`)

| ID | Capability | Summary Specification | Target Module |
| :--- | :--- | :--- | :--- |
| **FR-2.01** | **Business Calendars & Holidays** | Tenant-scoped working-hour schedules (timezone, weekly shift windows `Mon–Sun`, recurring/one-off `BusinessHoliday` dates) assignable per `Organisation` or `Property`. | Module 1 (Calendars) |
| **FR-2.02** | **SLA Policies & Targets** | Configurable `SlaPolicy` definitions per tenant/priority/category specifying `firstResponseMinutes` / `resolutionMinutes` (or calendar days), warning threshold `%`, and `clockMode` (`BUSINESS_HOURS` vs `CALENDAR_DAYS`). | Module 2 (SLA Engine) |
| **FR-2.03** | **Deterministic Fake Clock** | Injectable `ClockProvider` abstraction (`SystemClock` in production, `FakeClock` in dev/test) with Admin API (`/api/v1/admin/clock/*`) to set/advance/reset simulated time for deterministic SLA & escalation testing. | Module 1 (Fake Clock) |
| **FR-2.04** | **SLA Lifecycle Tracking & Pause/Resume** | Automatic `TicketSla` attachment on ticket creation; first-response clock stops on first staff reply/status change; resolution clock pauses on `ON_HOLD` and recalculates `resolutionDueAt` on resume. | Module 2 (SLA Engine) |
| **FR-2.05** | **Declarative JSON Routing Rules** | Tenant-scoped `RoutingRule` engine evaluating ordered JSON condition/action definitions at ticket creation/triage to assign teams, technicians (least-loaded + skill/coverage match), tags, or SLA clock modes. | Module 3 (Routing) |
| **FR-2.06** | **Amberline Closed-Branch Client Rule** | Branches marked `CLOSED` bypass business-hours calendars, route automatically to the `closed-branch` `TechnicianTeam`, and measure SLA targets in `CALENDAR_DAYS`; `OPEN` branches keep `BUSINESS_HOURS`. | Module 3 (Client Rule) |
| **FR-2.07** | **SLA Warning, Breach & Escalation Jobs** | BullMQ delayed/repeatable jobs detect approaching warnings (e.g., 75% elapsed) and SLA breaches, record immutable `TicketEvent` rows (`SLA_WARNING`, `SLA_BREACHED`, `TICKET_ESCALATED`), auto-escalate priority/notify admins, and emit Socket.io events. | Module 4 (Async & Alerts) |
| **FR-2.08** | **SLA Compliance Dashboard & Config UI** | Admin UI for managing Business Calendars, SLA Policies, Technician Teams, Routing Rule JSON editor/tester, Fake Clock dev toolbar, and SLA compliance / breach analytics cards. | Module 5 (UI & Analytics) |

### 3.2 Non-Functional Requirements (`NFR-2.01` to `NFR-2.06`)

| ID | Category | Requirement | Verification Method |
| :--- | :--- | :--- | :--- |
| **NFR-2.01** | **Multi-Tenant Isolation** | All Phase 2 tables (`BusinessCalendar`, `SlaPolicy`, `TicketSla`, `TechnicianTeam`, `RoutingRule`) enforce `organisationId` scoping and composite indexes; cross-tenant reads/mutations return `404`. | Vitest + Supertest integration suite |
| **NFR-2.02** | **Performance (Load)** | `GET /api/v1/tickets`, `GET /api/v1/tickets/:id`, and `GET /api/v1/analytics/summary` maintain **p95 latency < 300 ms** under **50 concurrent virtual users (VUs)**. | `k6` load test script in CI/staging |
| **NFR-2.03** | **Security Hardening** | Automated **OWASP ZAP** baseline scan passes with zero high/critical alerts; Fake Clock endpoints strictly disabled (`403`) when `NODE_ENV === 'production'` or `ENABLE_FAKE_CLOCK !== 'true'`. | OWASP ZAP CI job + unit/API tests |
| **NFR-2.04** | **Async Reliability & Idempotency** | All BullMQ SLA/routing/escalation jobs include `organisationId`, deterministic `jobId` deduplication, exponential backoff (3–5 attempts), and DLQ replay isolation. | Worker unit tests + Admin DLQ test |
| **NFR-2.05** | **Test Coverage** | Server service layer maintains **≥ 70% statement/line coverage** across Phase 1 + Phase 2 services, with deterministic Fake Clock tests covering timezone/weekend/holiday rollovers. | `vitest --coverage` |
| **NFR-2.06** | **Auditability & Concurrency** | Routing, SLA state changes, pauses, and breaches append immutable `TicketEvent` records inside the same `prisma.$transaction` as the ticket mutation. | Integration & concurrency tests |

### 3.3 Acceptance Criteria (`AC-2.1` to `AC-2.6`)

| AC ID | Scenario & Pass Condition |
| :--- | :--- |
| **AC-2.1** | **Business-Hours Rollover:** An `OPEN` branch ticket created Friday 16:30 (shift 09:00–17:00, weekends + Monday holiday excluded) with a 4-hour SLA sets `resolutionDueAt` to Tuesday 12:30 (verified via Fake Clock advance). |
| **AC-2.2** | **Amberline Closed-Branch Rule:** A ticket created for a `CLOSED` branch routes automatically to the `closed-branch` team, sets `clockMode = CALENDAR_DAYS`, and measures due timestamps in continuous 24×7 calendar days regardless of branch hours/holidays. |
| **AC-2.3** | **ON_HOLD Pause/Resume:** Moving an `IN_PROGRESS` ticket to `ON_HOLD` for 6 hours under Fake Clock pauses SLA elapsed time and shifts `resolutionDueAt` forward by the active clock delta upon resuming to `IN_PROGRESS`. |
| **AC-2.4** | **Automated Breach & Escalation:** Advancing the Fake Clock past `resolutionDueAt` triggers the SLA sweep/escalation job, marks `TicketSla.breachStatus = BREACHED`, emits `SLA_BREACHED` `TicketEvent`, and pushes a live Socket.io alert to staff. |
| **AC-2.5** | **Routing Rule Determinism & Tenant Safety:** Creating a ticket evaluates only the caller tenant's active `RoutingRule`s ordered by `priority ASC`, rejects malformed rule JSON with `400 ERR_VALIDATION_FAILED`, and isolates teams/rules across tenants (`404`). |
| **AC-2.6** | **Fake Clock Safety Gate:** Calling `/api/v1/admin/clock/advance` in `production` mode returns `403 FORBIDDEN` (`ERR_FAKE_CLOCK_DISABLED`). |

---

## 4. SLA Data Model & Calculation Engine (For Mentor Approval)

### 4.1 Entity Relationship Diagram (Phase 2 Extensions)

```mermaid
erDiagram
    Organisation ||--o{ BusinessCalendar : owns
    Organisation ||--o{ SlaPolicy : owns
    Organisation ||--o{ TechnicianTeam : owns
    Organisation ||--o{ RoutingRule : owns
    Organisation ||--o{ TicketSla : scopes

    BusinessCalendar ||--o{ BusinessHoliday : has
    BusinessCalendar ||--o{ Property : assigned_to
    BusinessCalendar ||--o{ SlaPolicy : default_for

    TechnicianTeam ||--o{ TechnicianTeamMember : contains
    TechnicianProfile ||--o{ TechnicianTeamMember : belongs_to
    TechnicianTeam ||--o{ Property : closed_branch_default

    Ticket ||--o| TicketSla : tracked_by
    SlaPolicy ||--o{ TicketSla : governs
    RoutingRule ||--o{ Ticket : matched_by
```

### 4.2 Canonical Prisma Schema Extensions

All new models follow `AGENTS.md` §6.1: strict `organisationId` foreign keys, composite `@@unique` / `@@index` constraints starting with `organisationId`, and versioned migrations via `prisma migrate dev`.

```prisma
// -----------------------------------------------------------------------------
// Phase 2 Enums
// -----------------------------------------------------------------------------

enum BranchOperationalStatus {
  OPEN
  CLOSED
}

enum SlaClockMode {
  BUSINESS_HOURS
  CALENDAR_DAYS
}

enum SlaBreachStatus {
  ON_TRACK
  WARNING
  BREACHED
  PAUSED
  MET
}

// Extend existing TicketEventType enum in prisma/schema.prisma:
//   SLA_STARTED
//   SLA_PAUSED
//   SLA_RESUMED
//   SLA_WARNING
//   SLA_BREACHED
//   TICKET_ROUTED
//   TICKET_ESCALATED

// -----------------------------------------------------------------------------
// Existing Model Additions
// -----------------------------------------------------------------------------

// On Property:
//   operationalStatus  BranchOperationalStatus @default(OPEN)
//   businessCalendarId String?
//   businessCalendar   BusinessCalendar?       @relation(fields: [businessCalendarId], references: [id])
//   closedBranchTeamId String?
//   closedBranchTeam   TechnicianTeam?         @relation(fields: [closedBranchTeamId], references: [id])

// -----------------------------------------------------------------------------
// New Phase 2 Models
// -----------------------------------------------------------------------------

model BusinessCalendar {
  id             String            @id @default(uuid())
  organisationId String
  organisation   Organisation      @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  name           String
  timezone       String            @default("UTC") // IANA timezone, e.g. "Europe/London", "Asia/Dhaka"
  isDefault      Boolean           @default(false)
  // JSON weekly schedule: { mon: [{ start: "09:00", end: "17:00" }], ..., sat: [], sun: [] }
  weeklyHours    Json
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt

  holidays       BusinessHoliday[]
  properties     Property[]
  slaPolicies    SlaPolicy[]

  @@unique([organisationId, name])
  @@index([organisationId])
  @@map("business_calendars")
}

model BusinessHoliday {
  id             String           @id @default(uuid())
  organisationId String
  organisation   Organisation     @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  calendarId     String
  calendar       BusinessCalendar @relation(fields: [calendarId], references: [id], onDelete: Cascade)
  date           DateTime         @db.Date
  name           String
  createdAt      DateTime         @default(now())

  @@unique([calendarId, date])
  @@index([organisationId, date])
  @@map("business_holidays")
}

model SlaPolicy {
  id                   String            @id @default(uuid())
  organisationId       String
  organisation         Organisation      @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  name                 String
  priority             TicketPriority
  category             String?           // Null = matches any category
  clockMode            SlaClockMode      @default(BUSINESS_HOURS)
  firstResponseMinutes Int               // Used when clockMode = BUSINESS_HOURS (or converted from days)
  resolutionMinutes    Int               // Target resolution duration in active clock minutes
  warningThresholdPct  Int               @default(75) // Emit SLA_WARNING at 75% elapsed
  businessCalendarId   String?
  businessCalendar     BusinessCalendar? @relation(fields: [businessCalendarId], references: [id])
  isActive             Boolean           @default(true)
  createdAt            DateTime          @default(now())
  updatedAt            DateTime          @updatedAt

  ticketSlas           TicketSla[]

  @@unique([organisationId, name])
  @@index([organisationId, priority, isActive])
  @@map("sla_policies")
}

model TicketSla {
  id                  String          @id @default(uuid())
  organisationId      String
  organisation        Organisation    @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  ticketId            String          @unique
  ticket              Ticket          @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  policyId            String
  policy              SlaPolicy       @relation(fields: [policyId], references: [id])
  clockMode           SlaClockMode
  startedAt           DateTime
  firstResponseDueAt  DateTime
  firstRespondedAt    DateTime?
  resolutionDueAt     DateTime
  pausedAt            DateTime?
  totalPausedSeconds  Int             @default(0)
  warningSentAt       DateTime?
  breachedAt          DateTime?
  breachStatus        SlaBreachStatus @default(ON_TRACK)
  createdAt           DateTime        @default(now())
  updatedAt           DateTime        @updatedAt

  @@index([organisationId, breachStatus, resolutionDueAt])
  @@map("ticket_slas")
}

model TechnicianTeam {
  id             String                 @id @default(uuid())
  organisationId String
  organisation   Organisation           @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  code           String                 // e.g. "closed-branch", "hvac-rapid", "general-ops"
  name           String
  isClosedBranch Boolean                @default(false)
  createdAt      DateTime               @default(now())
  updatedAt      DateTime               @updatedAt

  members        TechnicianTeamMember[]
  properties     Property[]

  @@unique([organisationId, code])
  @@index([organisationId])
  @@map("technician_teams")
}

model TechnicianTeamMember {
  id           String            @id @default(uuid())
  teamId       String
  team         TechnicianTeam    @relation(fields: [teamId], references: [id], onDelete: Cascade)
  technicianId String
  technician   TechnicianProfile @relation(fields: [technicianId], references: [id], onDelete: Cascade)
  isLead       Boolean           @default(false)
  createdAt    DateTime          @default(now())

  @@unique([teamId, technicianId])
  @@map("technician_team_members")
}

model RoutingRule {
  id             String       @id @default(uuid())
  organisationId String
  organisation   Organisation @relation(fields: [organisationId], references: [id], onDelete: Cascade)
  ruleKey        String
  name           String
  description    String?
  priority       Int          @default(100) // Lower number executes first
  stopOnMatch    Boolean      @default(true)
  isActive       Boolean      @default(true)
  definition     Json         // Validated against RoutingRuleDefinitionSchema (Section 6)
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  @@unique([organisationId, ruleKey])
  @@index([organisationId, isActive, priority])
  @@map("routing_rules")
}
```

### 4.3 Dual-Mode SLA Calculation Logic

1. **Clock Mode Selection (Amberline Rule Precedence):**
   - Step 1: Check `property.operationalStatus` (and any `SET_SLA_CLOCK_MODE` action emitted by `RoutingRule`s).
   - Step 2: If `property.operationalStatus === 'CLOSED'`, force `clockMode = CALENDAR_DAYS`.
   - Step 3: Otherwise (`OPEN`), use `policy.clockMode` (default `BUSINESS_HOURS`) paired with `property.businessCalendar ?? policy.businessCalendar ?? orgDefaultCalendar`.

2. **`CALENDAR_DAYS` Algorithm (Closed Branches):**
   - `dueAt = addSeconds(startedAt, targetMinutes * 60)` in UTC (1 calendar day = 1,440 minutes = 86,400 seconds; continuous 24×7 elapsed clock).
   - Ignores weekly shift windows and `BusinessHoliday` rows.

3. **`BUSINESS_HOURS` Algorithm (Open Branches):**
   - Convert `startedAt` into the calendar's IANA `timezone` (using `Intl.DateTimeFormat` / `luxon` or pure timezone-aware helper).
   - Iterate day-by-day:
     - Skip dates matching `BusinessHoliday.date` or days with empty shift intervals `[]`.
     - Intersect remaining `targetMinutes` against each shift window `[shiftStart, shiftEnd]`.
     - If `remainingMinutes <= windowMinutes`, return `windowStart + remainingMinutes` converted back to UTC.
     - Otherwise subtract `windowMinutes` and advance to the next valid shift window.
   - Guardrail: Max 365-day lookahead cap to prevent infinite loops on misconfigured zero-hour calendars (validated at calendar save time: at least 1 shift window per week required).

4. **`ON_HOLD` Pause & Resume Mechanics:**
   - On transition `IN_PROGRESS -> ON_HOLD`: set `ticketSla.pausedAt = clock.now()`, `breachStatus = PAUSED`, append `SLA_PAUSED` `TicketEvent`.
   - On transition `ON_HOLD -> IN_PROGRESS`:
     - Compute `pausedActiveMinutes` between `pausedAt` and `clock.now()` using the **ticket's active `clockMode`** (`CALENDAR_DAYS` adds raw wall-clock elapsed time; `BUSINESS_HOURS` adds only active business minutes elapsed while on hold so residents/branches aren't penalized for off-hours hold).
     - Increment `totalPausedSeconds`, extend `resolutionDueAt` by `pausedActiveMinutes`, clear `pausedAt`, restore `breachStatus = ON_TRACK` (or `WARNING` if threshold passed), re-enqueue BullMQ check jobs, and append `SLA_RESUMED` `TicketEvent`.

### 4.4 Deterministic Fake Clock Architecture (`ClockProvider`)

To allow mentors and automated tests to verify multi-day SLA rollovers and escalations instantaneously:

```typescript
export interface ClockProvider {
  now(): Date;
}
```

- **`SystemClock`:** Default in production; returns `new Date()`.
- **`FakeClock`:** Enabled **only** when `process.env.ENABLE_FAKE_CLOCK === 'true' && process.env.NODE_ENV !== 'production'`. Stores an in-memory + Redis-synced (`deskops:fake_clock:now`) ISO timestamp override so both the Express API process and BullMQ worker process observe the exact same simulated time.
- **Admin Fake Clock Endpoints (Dev/Test Only):**
  - `GET /api/v1/admin/clock` — returns `{ mode: 'SYSTEM' | 'FAKE', now: ISO8601 }`.
  - `POST /api/v1/admin/clock/set` — body `{ isoTimestamp: string }`.
  - `POST /api/v1/admin/clock/advance` — body `{ minutes?: number, hours?: number, days?: number }` — advances simulated clock and immediately runs an inline SLA sweep pass so tests observe `SLA_WARNING` / `SLA_BREACHED` without waiting for cron intervals.
  - `POST /api/v1/admin/clock/reset` — clears simulated override and reverts to system time.
- **Production Safety Guarantee:** If `NODE_ENV === 'production'`, all `/api/v1/admin/clock/*` mutation routes unconditionally return `403 FORBIDDEN` (`ERR_FAKE_CLOCK_DISABLED`).

---

## 5. BullMQ Background Job List (For Mentor Approval)

All queues share `DEFAULT_JOB_OPTIONS` (`attempts: 3–5`, exponential backoff, completed retention = 100, failed retention = 1,000 for DLQ inspection/replay) and **must include `organisationId`** in every job payload so `AdminService.listDeadLetterJobs()` and `replayDeadLetterJob()` preserve strict tenant isolation.

| Queue Name | Job Name | Trigger | Required Payload Fields | Idempotency Key (`jobId`) | Retry & Backoff | DLQ / Failure Behaviour |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `thumbnailQueue` *(Phase 1)* | `generate-thumbnail` | `POST /attachments/confirm` | `organisationId`, `ticketId`, `attachmentId`, `storageKey`, `mimeType` | `thumb:${attachmentId}` | 3 attempts, exp 1000ms | Preserved in DLQ; replayable in Admin DLQ UI. |
| `emailQueue` *(Phase 1, updated)* | `send-email` | Ticket reply, SLA warning, escalation alert | `organisationId`, `ticketId?`, `to`, `subject`, `template`, `context` | `email:${template}:${ticketId}:${windowKey}` | 3 attempts, exp 1000ms | Preserved in DLQ; tenant-scoped via `organisationId`. |
| `slaClockQueue` *(New)* | `check-sla-milestone` | Ticket creation, SLA resume from `ON_HOLD`, policy change | `organisationId`, `ticketId`, `ticketSlaId`, `milestone` (`WARNING` \| `FIRST_RESPONSE_BREACH` \| `RESOLUTION_BREACH`), `scheduledDueAt` | `sla:${ticketSlaId}:${milestone}:${scheduledDueAtEpoch}` | 5 attempts, exp 2000ms | Delayed job scheduled for exact due time; ignores stale `scheduledDueAt` if ticket already resolved/paused. |
| `slaBreachSweepQueue` *(New)* | `sweep-due-slas` | BullMQ repeatable cron (every 60s) + Fake Clock `advance` hook | `organisationId` (or fan-out per active org), `evaluatedAtIso` | `sla-sweep:${organisationId}:${minuteBucket}` | 3 attempts, exp 2000ms | Safety-net scanner ensuring no breach is missed if Redis restarts or Fake Clock jumps forward. |
| `routingQueue` *(New)* | `evaluate-async-routing` | Inbound email-to-ticket webhook or bulk re-triage | `organisationId`, `ticketId`, `triggerEvent` (`CREATED` \| `RETRIAGED`) | `route:${ticketId}:${triggerEvent}:${version}` | 3 attempts, exp 1000ms | Runs inside `prisma.$transaction` with status guard; skips if already assigned. |
| `escalationQueue` *(New)* | `execute-sla-escalation` | Enqueued on `SLA_WARNING` / `SLA_BREACHED` detection | `organisationId`, `ticketId`, `ticketSlaId`, `escalationLevel` (`1` \| `2`), `reason` | `esc:${ticketSlaId}:L${escalationLevel}` | 5 attempts, exp 2000ms | Elevates priority (up to `URGENT`), notifies org admins & watchers, logs `TICKET_ESCALATED`, emits Socket.io event. |

---

## 6. Routing Rule JSON Format & Validation Schema (For Mentor Approval)

### 6.1 Design Goals
- Stored in `RoutingRule.definition` (`Json` column) and validated synchronously on create/update via **Zod** before persisting.
- Deterministic evaluation: active rules for `organisationId` are sorted by `priority ASC, createdAt ASC`.
- Pure & auditable: each matched rule logs its `ruleKey` and executed actions in `TicketEvent.metadata` (`TICKET_ROUTED`).

### 6.2 Canonical JSON Schema (Draft 2020-12)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://deskops.internal/schemas/routing-rule-v1.json",
  "title": "DeskOpsRoutingRuleDefinition",
  "type": "object",
  "required": ["schemaVersion", "match", "conditions", "actions"],
  "additionalProperties": false,
  "properties": {
    "schemaVersion": {
      "type": "string",
      "const": "1.0"
    },
    "match": {
      "type": "string",
      "enum": ["ALL", "ANY"]
    },
    "conditions": {
      "type": "array",
      "minItems": 1,
      "maxItems": 20,
      "items": {
        "type": "object",
        "required": ["field", "operator", "value"],
        "additionalProperties": false,
        "properties": {
          "field": {
            "type": "string",
            "enum": [
              "property.operationalStatus",
              "property.code",
              "ticket.category",
              "ticket.priority",
              "ticket.title",
              "ticket.description",
              "ticket.source"
            ]
          },
          "operator": {
            "type": "string",
            "enum": ["eq", "neq", "in", "not_in", "contains", "regex"]
          },
          "value": {
            "oneOf": [
              { "type": "string" },
              { "type": "array", "items": { "type": "string" }, "minItems": 1 }
            ]
          },
          "caseSensitive": {
            "type": "boolean",
            "default": false
          }
        }
      }
    },
    "actions": {
      "type": "array",
      "minItems": 1,
      "maxItems": 10,
      "items": {
        "type": "object",
        "required": ["type", "params"],
        "additionalProperties": false,
        "properties": {
          "type": {
            "type": "string",
            "enum": [
              "ASSIGN_TEAM",
              "ASSIGN_LEAST_LOADED_TECH",
              "SET_SLA_CLOCK_MODE",
              "APPLY_SLA_POLICY",
              "SET_PRIORITY",
              "ADD_WATCHER"
            ]
          },
          "params": {
            "type": "object",
            "additionalProperties": false,
            "properties": {
              "teamCode": { "type": "string", "minLength": 1 },
              "requiredSkill": {
                "type": "string",
                "enum": [
                  "PLUMBING",
                  "ELECTRICAL",
                  "HVAC",
                  "CARPENTRY",
                  "LOCKSMITH",
                  "GENERAL_MAINTENANCE",
                  "HAZARD"
                ]
              },
              "clockMode": {
                "type": "string",
                "enum": ["BUSINESS_HOURS", "CALENDAR_DAYS"]
              },
              "slaPolicyName": { "type": "string", "minLength": 1 },
              "priority": {
                "type": "string",
                "enum": ["LOW", "MEDIUM", "HIGH", "URGENT"]
              },
              "userId": { "type": "string", "format": "uuid" }
            }
          }
        }
      }
    }
  }
}
```

### 6.3 Validated Rule Examples (Including Amberline Closed-Branch Rule)

#### Example A: Amberline Civic Library Group — Closed-Branch Rule (Priority `10`, `stopOnMatch: true`)
```json
{
  "schemaVersion": "1.0",
  "match": "ALL",
  "conditions": [
    {
      "field": "property.operationalStatus",
      "operator": "eq",
      "value": "CLOSED"
    }
  ],
  "actions": [
    {
      "type": "ASSIGN_TEAM",
      "params": {
        "teamCode": "closed-branch"
      }
    },
    {
      "type": "SET_SLA_CLOCK_MODE",
      "params": {
        "clockMode": "CALENDAR_DAYS"
      }
    }
  ]
}
```

#### Example B: Open-Branch Plumbing Dispatch (Priority `50`, `stopOnMatch: true`)
```json
{
  "schemaVersion": "1.0",
  "match": "ALL",
  "conditions": [
    {
      "field": "property.operationalStatus",
      "operator": "eq",
      "value": "OPEN"
    },
    {
      "field": "ticket.category",
      "operator": "in",
      "value": ["Plumbing", "Water"]
    }
  ],
  "actions": [
    {
      "type": "ASSIGN_LEAST_LOADED_TECH",
      "params": {
        "requiredSkill": "PLUMBING"
      }
    },
    {
      "type": "SET_SLA_CLOCK_MODE",
      "params": {
        "clockMode": "BUSINESS_HOURS"
      }
    }
  ]
}
```

#### Example C: Safety Hazard Escalation Compatibility (`FR-1.08`, Priority `5`, `stopOnMatch: false`)
```json
{
  "schemaVersion": "1.0",
  "match": "ANY",
  "conditions": [
    {
      "field": "ticket.description",
      "operator": "contains",
      "value": "gas leak"
    },
    {
      "field": "ticket.description",
      "operator": "contains",
      "value": "electrical fire"
    }
  ],
  "actions": [
    {
      "type": "SET_PRIORITY",
      "params": {
        "priority": "URGENT"
      }
    }
  ]
}
```

---

## 7. Planned Phase 2 API Surface (`/api/v1`)

| Method & Path | Role(s) | Purpose |
| :--- | :--- | :--- |
| `GET / POST / PATCH / DELETE /api/v1/sla/calendars` | `ORGANISATION_ADMIN` | Manage tenant `BusinessCalendar`s and `BusinessHoliday`s (`FR-2.01`). |
| `GET / POST / PATCH /api/v1/sla/policies` | `ORGANISATION_ADMIN` | Manage `SlaPolicy` targets and `clockMode` defaults (`FR-2.02`). |
| `GET /api/v1/tickets/:id/sla` | `ADMIN`, `TECH`, `RESIDENT` (own) | View ticket's `TicketSla` deadlines, paused seconds, and breach status (`FR-2.04`). |
| `GET / POST / PATCH / DELETE /api/v1/routing-rules` | `ORGANISATION_ADMIN` | Manage Zod-validated JSON routing rules (`FR-2.05`). |
| `POST /api/v1/routing-rules/dry-run` | `ORGANISATION_ADMIN` | Simulate rule evaluation against a sample ticket payload without mutating DB. |
| `GET / POST /api/v1/teams` | `ORGANISATION_ADMIN` | Manage `TechnicianTeam`s (including `closed-branch` team) and memberships. |
| `PATCH /api/v1/properties/:id/status` | `ORGANISATION_ADMIN` | Toggle `Property.operationalStatus` (`OPEN` / `CLOSED`) for Amberline branch handling. |
| `GET / POST /api/v1/admin/clock{,/set,/advance,/reset}` | `ORGANISATION_ADMIN` (dev/test only) | Deterministic Fake Clock controls (`403` in production) (`FR-2.03`). |
| `GET /api/v1/analytics/sla` | `ORGANISATION_ADMIN` | SLA compliance rate, breach breakdown by branch status, and MTTA/MTTR metrics (`FR-2.08`). |

---

## 8. Mentor Sign-Off Checklist (Week 1)

- [x] **Requirements (`FR-2.01`–`FR-2.08`, `NFR-2.01`–`NFR-2.06`, `AC-2.1`–`AC-2.6`)** mapped in Section 3.
- [x] **Amberline Civic Library Group** closed-branch routing + calendar-days SLA rule designed in Sections 2, 4, and 6.
- [x] **SLA Data Model & Calculation Engine** (including `BUSINESS_HOURS` vs `CALENDAR_DAYS`, `ON_HOLD` pause/resume, and Fake Clock) specified in Section 4.
- [x] **BullMQ Background Job List** with tenant-scoped payloads, idempotency keys, retries, and DLQ behavior specified in Section 5.
- [x] **Routing Rule JSON Format & Schema** + validated examples specified in Section 6.
