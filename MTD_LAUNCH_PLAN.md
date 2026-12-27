# MTD2 — Minimum MTD Income Tax build plan

Written 2026-12-21. Replaces `EXECUTION_PLAN.md` (March 2026, out of date). Follows Phase 1 of
`UK-BUSINESS-TAX-FILING-EXPANSION.md`.

## Goal

Build the smallest product HMRC recognises to production-ready: an HMRC "in-year product" for
self-employment.

## Target product: in-year, self-employment

| Required API (in-year) | Version | MTD2 status |
|---|---|---|
| Business Details | 2.0 | Built, sandbox-tested |
| Obligations | 3.0 | Built, sandbox-tested |
| Self-Employment Business | 5.0 | Built, sandbox-tested (cumulative quarterly update) |
| Individual Calculations | 9.0 | Code switched to 9.0; sandbox app must be subscribed to 9.0 before it can be tested |

Year-end / final declaration stays sandbox-only and is hidden in production.

Fraud-prevention headers are required on every HMRC call.

Requirement-by-requirement evidence is tracked in
[MTD-INCOME-TAX-PRODUCTION-READINESS.md](MTD-INCOME-TAX-PRODUCTION-READINESS.md). This file is the work order.

## Commits

- Each numbered item (1a, 1b, … 3) is its own commit, made as soon as that item is done and checked
  (typecheck passes; sandbox journey passes where HMRC calls are touched).
- Work goes on a branch and reaches `main` by pull request; nothing is left uncommitted between items.
- Commit message names the plan item, e.g. `1d: Individual Calculations 9.0`.

## Step 1 — make main deployable (≈2 days)

Dependencies: 1a before everything; 1b and 1c before any production deploy.

- 1a. Merge PR #1 (sign-in pages, per-user security, encrypted tokens, OAuth state, real HMRC flows).
- 1b. Separate Convex production deployment; deploy Convex functions in the Vercel build with a deploy key,
  so screens and database code always match. Production currently shares the dev database.
- 1c. Clerk production instance (production currently uses development keys). Needs a domain decision.
- 1d. Individual Calculations 9.0 (`lib/hmrc/api.ts`). Code done; verify with the sandbox journey once the
  sandbox app is subscribed to 9.0.
- 1e. Server-side Convex calls: retry connection timeouts so one network blip does not fail a submission flow.

## Step 2 — HMRC compliance (≈2–3 days)

- 2a. Fraud-prevention headers: send the full set for WEB_APP_VIA_SERVER, validate every API call with HMRC's
  Test Fraud Prevention Headers API in the sandbox, fix until it reports no errors. Keep the evidence.
- 2b. Test every endpoint used, in the sandbox, with a test user; keep the evidence (the sandbox journey
  covers business list, obligations, quarterly update, calculation).
- 2c. Privacy policy and terms pages, including where customer data is stored (Vercel, Convex, Clerk).
- 2d. Hide year-end / final declaration and sandbox-only pages in production.

## Step 3 — fix what users see (≈1 day)

- Transactions page sideways overflow (grid child `min-width: 0`, 7 pages).
- "No obligations" shown as an error on Overview (treat HMRC 404 as an empty list).
- Remove template leftovers ("Starter DIY · Demo", "Create Next App", dead Quick Create / Inbox buttons).
- Remove Typesense from the Transactions page (not in use).

## Step 4 — verify

Automated smoke test (sign-in → every page → sign-out) on a preview deployment, then production with
HMRC production credentials (separate from sandbox credentials).

## Out of scope for this build

Property Business, BSAS, Losses, Tax Liability Adjustments, Supplementary Information, agents, VAT and the
other expansion phases, AI classification, R2 receipts.

## Estimate

About 5–6 days of engineering (estimate).
