# ADR-0003: Dual-Mode SLA Engine, Deterministic Fake Clock, and JSON Routing Rules

- **Status:** Proposed (Week 1 Mentor Review)
- **Date:** 2026-12-10
- **Deciders:** Md. Shihab Shahriar (Solo Owner, `rushdv/deskops`)

## Context
Phase 2 requires DeskOps to enforce SLA targets (first response and resolution), support multi-day time-advance testing, and implement the **Amberline Civic Library Group** client rule:
> *"When a branch is closed, repairs there cannot wait for business hours. Please route tickets from a closed branch to our closed-branch team, and measure their targets in calendar days. Open branches keep the business-hours rule."*

Evaluating business-hours rollovers across weekends, holidays, and `ON_HOLD` pauses using raw wall-clock `new Date()` makes automated tests slow and non-deterministic. Hardcoding routing logic in `if/else` blocks also makes tenant rule customization brittle.

## Decision
1. **Inject a `ClockProvider` abstraction (`SystemClock` vs `FakeClock`)** across all SLA, ticket lifecycle, and escalation services. When `ENABLE_FAKE_CLOCK=true` and `NODE_ENV !== 'production'`, `FakeClock` reads a Redis-synchronized simulated timestamp controllable via `/api/v1/admin/clock/*`. Production environments hard-reject Fake Clock mutations with `403 ERR_FAKE_CLOCK_DISABLED`.
2. **Support dual SLA clock modes (`BUSINESS_HOURS` and `CALENDAR_DAYS`) on `TicketSla`:** `OPEN` branches calculate deadlines against tenant `BusinessCalendar` + `BusinessHoliday` intervals; `CLOSED` branches force `CALENDAR_DAYS` (continuous 24×7 elapsed days).
3. **Model tenant routing via ordered, Zod-validated `RoutingRule` JSON definitions** evaluated inside the ticket creation/triage `prisma.$transaction`, appending immutable `TICKET_ROUTED` `TicketEvent` records while remaining compatible with Phase 1 `RuleInterceptor` (`FR-1.08` hazard gate).

## Consequences
- **Positive:** Multi-day SLA rollovers, pause/resume adjustments, and breach escalations can be tested deterministically in milliseconds without `sleep()`.
- **Positive:** Amberline's closed-branch rule works via explicit schema state (`Property.operationalStatus`) plus declarative routing JSON rather than fragile string hacks.
- **Trade-off:** BullMQ delayed jobs must pair exact scheduled due checks with a safety-net `slaBreachSweepQueue` sweep hook triggered on Fake Clock advances.
