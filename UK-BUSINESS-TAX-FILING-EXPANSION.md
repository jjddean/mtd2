# UK Business Tax & Filing Expansion Plan

## Purpose

This document records the product direction for `mtd2`.

The existing MTD Income Tax application is not a standalone dead-end product. It is the first tax module in a broader UK business tax and filing platform.

The direction is one product and one shared codebase, with separate tax modules only where the filing regime genuinely requires separate rules, payloads, workflows or submissions.

## Existing foundation

The current application already provides a substantial shared foundation:

- Clerk authentication
- Convex data layer
- business onboarding
- HMRC OAuth/API integration
- transactions and transaction review
- accounting periods
- quarterly update workflow
- tax-estimate/calculation workflow
- year-end workflow
- agent/client workspace
- document storage
- audit/activity history
- HMRC fraud-prevention-header handling
- search/indexing integration

This foundation should be hardened and reused rather than replaced by separate applications.

## Product target

The product should grow from:

```text
MTD Income Tax
  -> self-employed / sole traders
  -> property businesses / landlords
  -> agents acting for those taxpayers
```

into:

```text
UK Business Tax & Filing
  -> Sole traders
       -> MTD Income Tax
       -> Self Assessment
       -> VAT
       -> CIS where applicable

  -> Property businesses / landlords
       -> MTD Income Tax
       -> Self Assessment
       -> VAT where applicable

  -> Partnerships
       -> Partnership filing
       -> VAT
       -> CIS where applicable

  -> Limited companies
       -> VAT
       -> CIS where applicable
       -> Corporation Tax / CT600
       -> iXBRL accounts and computations
       -> Companies House filing

  -> Accountants / tax agents
       -> multi-client workspace across supported taxes and filing regimes
```

## Product principle

Do not create a new application for each tax.

Use a shared business/tax operating layer:

```text
User
 -> Organisation / Business
 -> Taxpayer / Entity
 -> Agent Relationship
 -> Transactions
 -> Documents
 -> Accounting Periods
 -> Tax Obligations
 -> Calculations
 -> Returns / Updates
 -> Submissions
 -> HMRC Responses
 -> Evidence / Audit History
```

Tax-specific modules should plug into this shared model.

## Build order

### Phase 1 — Finish the existing MTD Income Tax product

Complete and harden what is already built before expanding scope.

Required close-out work includes:

- complete the real HMRC quarterly journey using real business and obligation data
- complete year-end, calculation and final declaration sequencing
- close OAuth state handling
- protect HMRC tokens appropriately
- complete tenant isolation and ownership enforcement
- normalize and verify fraud-prevention-header handling
- remove sensitive logging
- complete sandbox end-to-end evidence
- complete production-readiness verification

### Phase 2 — VAT

Add VAT as the first major business expansion.

Reuse:

- businesses
- transactions
- periods
- HMRC OAuth
- obligations
- submissions
- agent relationships
- audit evidence
- documents

Add VAT-specific:

- VAT registration/tax context
- VAT obligations
- VAT return preparation
- VAT return submission
- liabilities
- payments
- penalties/status where supported
- VAT-specific validation and evidence

This expands the product beyond individuals and brings limited companies and partnerships into the customer base.

### Phase 3 — Broader Self Assessment

Expand beyond the current MTD self-employment/property path into broader Self Assessment support.

The architecture should be capable of supporting taxpayer income sources and supplementary filing areas without duplicating the existing transaction, business, document, period and submission layers.

### Phase 4 — CIS

Add CIS support for construction customers.

Support the appropriate contractor/subcontractor workflows as separate CIS capabilities while keeping the same business, agent, transaction, document and evidence foundation.

### Phase 5 — Partnership depth

Add partnership-specific filing and workflow requirements.

Do not model a partnership as a disguised sole trader. Add the required entity and filing distinctions while preserving the shared platform.

### Phase 6 — Limited-company tax and accounts

Add the company filing layer:

```text
Company records
 -> accounts
 -> Corporation Tax computation
 -> CT600
 -> iXBRL accounts/computations
 -> HMRC submission
 -> Companies House filing
```

This is a separate tax engine, but not a separate product.

It should reuse the platform's:

- identity
- organisations
- transactions
- documents
- periods
- agent workspace
- evidence/audit trail
- submission infrastructure
- permissions

## Agent workspace

The agent workspace should become a first-class cross-tax capability.

One agent account should be able to manage supported clients across:

- MTD Income Tax
- Self Assessment
- VAT
- CIS
- partnerships
- Corporation Tax/company filing

The agent model should not be rebuilt independently inside each tax module.

## Architecture rules

1. Do not duplicate the business, taxpayer, transaction, document, period, agent or audit models unless a regulatory distinction requires a separate domain object.
2. Do not mix tax-specific payload logic into shared infrastructure.
3. Keep HMRC service contracts versioned and isolated by service.
4. Validate external API payloads at runtime.
5. Never invent taxpayer values to make a submission pass.
6. Fail closed where legally required evidence or identifiers are missing.
7. Keep sandbox and production configuration explicit.
8. Preserve a complete evidence trail for tax calculations and submissions.
9. Treat agents, businesses and taxpayers as explicit authorised relationships, not UI-only filters.
10. New modules must not weaken existing tenant isolation or security boundaries.

## Commercial position

The intended product is not:

> software only for sole traders and landlords.

The intended product is:

> a UK business tax and filing workspace that takes businesses from records and transactions through tax obligations, calculations, returns, HMRC filing and agent-managed compliance.

MTD Income Tax is the first implemented filing regime in that platform.

## Immediate rule

Do not start VAT, CIS, partnership or company-tax implementation until the existing MTD Income Tax core has passed its security, HMRC sandbox and production-readiness gates.

Future modules should influence architecture decisions now, but should not be implemented prematurely.
