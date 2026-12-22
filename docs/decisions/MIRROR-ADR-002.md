# MIRROR-ADR-002 — Free and Pro plans

**Status:** Proposed (pending founder approval through the pull request)  
**Product:** MirrorAI  
**References:** MIRROR-CONST-001, MIRROR-PRD-001 (out of scope: *advanced* subscription systems), MIRROR-ADR-001

## Context

NestHive needs a sustainable model for MirrorAI ahead of a Google Play release. MirrorAI is a safety product: a person facing a scam must never be left without guidance because of a paywall. MIRROR-PRD-001 keeps *advanced* subscription systems out of v0.1, so this decision stays deliberately minimal.

## Decision

1. **Free plan** — a daily allowance of `FREE_DAILY_CHECKS = 10` message analyses (the server-backed check).
2. **Always free, on every plan** — Shield self-checks, the on-device link check, lessons, the quiz, the verification guide and every safety recommendation.
3. **When the allowance runs out** — the automated assessment pauses until the next day, but a limit card still shows immediate protective steps and a path to the free link check. No result is hidden or degraded.
4. **Pro** — no daily limit on message analyses.
5. **No payment in the app yet** — Pro opens only through one 14-day free trial stored on the device. The paid subscription will be wired through Google Play Billing in a later issue; until then the subscribe button is disabled and labelled "coming soon". Nothing is sold and no purchase is simulated.

## Consequences

- The counter lives in `localStorage`; it is a fair-use nudge, not a security boundary. Server-side rate limiting remains the protection for API cost.
- No new backend, database or account system is introduced (consistent with AGENTS.md and ADR-001).
- Real billing, receipt validation and any Pro extras (saved history, PDF reports) require their own issue and, where they touch architecture, a superseding ADR.

**MirrorAI — A NestHive Product**
