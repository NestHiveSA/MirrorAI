# MIRROR-ADR-003 — Share-to-MirrorAI and shareable result card

**Status:** Proposed (pending founder approval through the pull request)  
**Product:** MirrorAI  
**References:** MIRROR-CONST-001, MIRROR-PRD-001, MIRROR-ADR-001, MIRROR-ADR-002, NestHive feasibility review (Dec 2026)

## Context

A NestHive feasibility review of a consumer anti-fraud app found that the most useful improvement is to cut the steps between receiving a suspicious message and checking it, and to let people warn others without exposing private content. The review's product suggestions are adopted inside MirrorAI itself; no separate app or brand is created.

## Decision

1. **Share to MirrorAI (Android).** MirrorAI registers for `ACTION_SEND` with `text/plain`. Text or a link shared from WhatsApp, Facebook, SMS or a browser opens the Check screen, fills the message and link boxes, and runs the check at once (it counts toward the daily allowance of ADR-002). MirrorAI requests no permission to read other apps' messages and only sees what the user chooses to share. Shared text is capped at 5,000 characters and is not stored.
2. **Shareable result card.** After a check, the user can share an image card showing only the risk level, the standard summary, one protective tip, the slogan and "MirrorAI • NestHive". The checked message, links, phone numbers and sender never appear on the card. When nothing was detected, the card keeps the existing wording that this does not mean the content is safe.
3. **Slogan.** «قبل ما تضغط، تحقّق» / « Avant de cliquer, vérifiez » on the home screen and on the card.
4. **External reputation services.** The VirusTotal public API must not be used: its terms forbid commercial products. Any future reputation service must explicitly allow commercial use and be called from the API, never from the app.

## Consequences

- One fewer copy-paste step for the most common case (a link or message in a chat app).
- The card spreads awareness without spreading personal data.
- Native code grows slightly (`MainActivity`: share intake and a `MirrorShare.shareImage` bridge using the existing FileProvider).
- Deferred: community scam reports with moderation, the four-episode awareness campaign, Google Play listing and the CNDP declaration.
