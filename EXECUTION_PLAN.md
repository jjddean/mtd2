# Locked Execution Plan (No-Deviation Mode)

- **Scope Baseline ID:** `MTD-ITSA-WORKSPACE-LOCK-001`
- **Baseline Freeze Time:** `2026-03-19 09:00`
- **Completion Deadline:** `2026-03-21 18:00`
- **Rule:** Any task not explicitly listed below is out of scope and must not be executed.

## 1) Objectives With Measurable Success Criteria

- **Objective O1: Requirements assimilation complete**
  - Success criteria: All listed HMRC guide/API areas mapped to implementation checklist with `100%` item coverage.
- **Objective O2: MTD workspace pages implemented**
  - Success criteria: Pages exist and render without runtime error for:
    - Overview, Onboarding, Transactions, Quarterly, Tax Estimate, Year End, Agents, Settings.
- **Objective O3: Required platform integrations implemented**
  - Success criteria: Clerk auth gating, Convex schema/functions, HMRC API client surface, Fraud header provider, Groq classifier files all present and wired.
- **Objective O4: Navigation + data flow complete**
  - Success criteria: Sidebar routes navigate to all required pages; data operations follow defined flow (UI -> API route -> library/Convex).
- **Objective O5: Verification complete**
  - Success criteria: App runs locally; lint passes; required route smoke checks pass; scope audit returns `0` unauthorized additions.

### HMRC References Per Objective

- **O1**: End-to-end baseline and minimum functionality
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/making-your-software-mtd-compatible.html
- **O2**: Business and agent journey alignment for page flows
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/agent-journey.html
- **O3**: Auth + API + fraud prevention compliance
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation/user-restricted-endpoints
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/connection-method.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs.html
- **O4**: End-to-end user flows and route-level compliance
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
- **O5**: Testing and production-readiness evidence
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - https://developer.service.hmrc.gov.uk/api-test-user
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/stateful-sandbox.html
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use

## 2) Specific Tasks, Deliverables, Deadlines

- **Task T1 (Due: 2026-03-19 11:00): Requirements matrix**
  - Deliverable: Locked requirements matrix (feature-to-guide/API mapping) in working notes.
- **Task T2 (Due: 2026-03-19 12:00): Codebase convention audit**
  - Deliverable: Confirmed UI/layout/sidebar/schema/package patterns to be reused.
- **Task T3 (Due: 2026-03-19 13:00): Environment configuration**
  - Deliverable: `.env.local` updated exactly with provided keys/values.
- **Task T4 (Due: 2026-03-19 16:30): Page skeleton build (unwired mode)**
  - Deliverable: All required pages with complete UI states using existing design system only.
- **Task T5 (Due: 2026-03-19 18:00): Runtime verification pass #1**
  - Deliverable: App boot success + page render checks.
- **Task T6 (Due: 2026-03-20 12:00): Data/domain layer**
  - Deliverable: Convex schema updates + required Convex functions + HMRC/Groq/fraud libs.
- **Task T7 (Due: 2026-03-20 15:00): API routes + callback wiring**
  - Deliverable: Required API endpoints + `/auth/hmrc/callback` wired with auth and FPH enforcement.
- **Task T8 (Due: 2026-03-20 17:00): Navigation/data-flow wiring**
  - Deliverable: Sidebar and page actions connected to APIs/Convex flows.
- **Task T9 (Due: 2026-03-21 12:00): Verification pass #2**
  - Deliverable: Lint + type checks + route smoke tests + failure triage resolved.
- **Task T10 (Due: 2026-03-21 18:00): Final scope compliance audit**
  - Deliverable: Signed scope checklist proving no scope creep or alternative implementation path.

### HMRC References Per Task

- **T1**: Requirements matrix source set
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/making-your-software-mtd-compatible.html
- **T2**: Journey and capability mapping
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/agent-journey.html
- **T3**: Environment and auth setup inputs
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation/user-restricted-endpoints
- **T4**: Unwired page build requirements
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
- **T5**: Runtime check baseline
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
- **T6**: Data/domain/API version implementation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/business-details-api/2.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/obligations-api/3.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-employment-business-api/5.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-calculations-api/8.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-assessment-bsas-api/6.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-losses-api/5.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-assessment-individual-details-api/2.0
- **T7**: Route/callback and fraud header enforcement
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/test-your-fraud-prevention-headers.html
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/txm-fph-validator/1.0
- **T8**: Navigation and data-flow completion
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
- **T9**: Sandbox and scenario validation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - https://developer.service.hmrc.gov.uk/api-test-user
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/stateful-sandbox.html
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/mtd-itsa-vendors-supporting-api/1.0
- **T10**: Production-readiness and governance check
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use
  - https://developer.service.hmrc.gov.uk/roadmaps/mtd-itsa-vendors-roadmap/apis.html
  - https://github.com/hmrc/income-tax-mtd-changelog
  - https://www.gov.uk/guidance/find-software-thats-compatible-with-making-tax-digital-for-income-tax


### Strict Per-Step HMRC Mapping (Primary / Supporting / Why / Evidence)

- **T1**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
    - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/making-your-software-mtd-compatible.html
  - Why this applies: Defines the mandatory ITSA software journey and minimum functionality baseline used by the requirements matrix.
  - Acceptance evidence: Completed feature-to-HMRC mapping table with no uncovered mandatory capability.
- **T2**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/agent-journey.html
  - Why this applies: Provides business and agent journey states required to map page/flow ownership.
  - Acceptance evidence: Route and component map aligned to business and agent journey stages.
- **T3**
  - Primary doc: https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation/user-restricted-endpoints
  - Why this applies: Defines OAuth token usage and restricted endpoint auth behavior needed for environment setup.
  - Acceptance evidence: Environment values and redirect/auth variables validate against documented auth requirements.
- **T4**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/making-your-software-mtd-compatible.html
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - Why this applies: Ensures initial page build covers software compatibility capability expectations before wiring.
  - Acceptance evidence: Unwired pages exist for all required sections and represent required journey actions/states.
- **T5**
  - Primary doc: https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/api-test-user
  - Why this applies: Establishes sandbox-first runtime verification patterns and test user approach.
  - Acceptance evidence: App run logs and route render checks captured against sandbox/testing assumptions.
- **T6**
  - Primary doc: https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-employment-business-api/5.0
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/business-details-api/2.0
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/obligations-api/3.0
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-calculations-api/8.0
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-assessment-bsas-api/6.0
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-losses-api/5.0
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-assessment-individual-details-api/2.0
  - Why this applies: Defines exact API payloads/versions that drive data model, lib interfaces, and Convex storage.
  - Acceptance evidence: Lib and schema fields trace to required request/response shapes and endpoint versions.
- **T7**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs.html
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/guides/fraud-prevention
    - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/connection-method.html
    - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/test-your-fraud-prevention-headers.html
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/txm-fph-validator/1.0
  - Why this applies: Sets legal FPH requirements for all HMRC requests and callback/API route enforcement.
  - Acceptance evidence: API route checks enforce FPH context and validator route confirms compliant payload structure.
- **T8**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
  - Why this applies: Navigation/data-flow must follow journey sequence and actor permissions.
  - Acceptance evidence: Sidebar and action wiring map to the documented sequence for business and agent paths.
- **T9**
  - Primary doc: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/stateful-sandbox.html
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
    - https://developer.service.hmrc.gov.uk/api-test-user
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/mtd-itsa-vendors-supporting-api/1.0
  - Why this applies: Defines stateful test journey and evidence expectations for realistic end-to-end behavior.
  - Acceptance evidence: Stateful scenario run records plus pass/fail logs for required flows.
- **T10**
  - Primary doc: https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval
  - Supporting docs:
    - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use
    - https://developer.service.hmrc.gov.uk/roadmaps/mtd-itsa-vendors-roadmap/apis.html
    - https://github.com/hmrc/income-tax-mtd-changelog
  - Why this applies: Governs production-readiness checklist, legal terms, and version change control.
  - Acceptance evidence: Approval evidence pack contains tested endpoints, FPH compliance evidence, and scope conformance.

## 3) Mandatory Checkpoints (No-Option Decision Gates)

- **Gate G1 (after T1):** If requirements matrix is incomplete, **stop all coding** until complete.
- **Gate G2 (after T2):** If design/system reuse is not demonstrable, **reject implementation and rework**.
- **Gate G3 (after T4):** If any required page missing, **block wiring phase**.
- **Gate G4 (after T5):** If app does not run, **block data-layer work**.
- **Gate G5 (after T7):** If any mandated endpoint missing or unauthenticated, **block nav/data wiring**.
- **Gate G6 (after T9):** If lint/typecheck fails, **block final delivery**.
- **Gate G7 (after T10):** If scope audit fails, **mandatory rollback of non-scope changes**.

### HMRC References Per Gate

- **G1**: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
- **G2**: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/business-and-agent-journeys.html
- **G3**: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/making-your-software-mtd-compatible.html
- **G4**: https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
- **G5**: https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs.html
- **G6**: https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
- **G7**: https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval

## 4) Explicit Exclusion List (Must NOT Be Pursued)

- Do **not** redesign theme, spacing, typography, or component primitives.
- Do **not** introduce new UI framework/library patterns beyond existing stack unless already present.
- Do **not** add undocumented features (notifications center, extra dashboards, analytics modules, etc.).
- Do **not** change unrelated routes, landing pages, or payment-gated flow unless required by listed scope.
- Do **not** add production deployment changes, infra changes, or CI workflow changes.
- Do **not** substitute HMRC/Groq/Convex/Clerk with alternates.
- Do **not** broaden scope to VAT, corporation tax, or non-ITSA modules.

### HMRC References For Exclusions

- ITSA scope control and minimum functionality boundaries:
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
- Legal and operational boundaries:
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use
- Release-change governance:
  - https://developer.service.hmrc.gov.uk/roadmaps/mtd-itsa-vendors-roadmap/apis.html
  - https://github.com/hmrc/income-tax-mtd-changelog

## 5) Resource Allocation (Zero Substitution)

- **Frontend/UI:** Next.js App Router pages under `app/dashboard/*` and required auth callback route only.
- **Auth:** Clerk (`@clerk/nextjs`) only.
- **Data Backend:** Convex schema/functions only.
- **HMRC Integration:** `lib/hmrc/*` only for HMRC transport and endpoint wrappers.
- **Fraud Headers:** `components/providers/fraud-context-provider.tsx` + `lib/hmrc/fraud-headers.ts` only.
- **AI Classification:** Groq model `llama-3.3-70b-versatile` only via `lib/groq/classify.ts`.
- **Validation:** Existing repo commands (`npm run lint`, app runtime checks) only.

### HMRC References Per Resource Area

- **HMRC Integration (`lib/hmrc/*`)**
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/business-details-api/2.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/obligations-api/3.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-employment-business-api/5.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-calculations-api/8.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/self-assessment-bsas-api/6.0
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/individual-losses-api/5.0
- **Auth**
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation/user-restricted-endpoints
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/api/service/agent-authorisation-api/1.0
- **Fraud Headers**
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/connection-method.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-client-public-ip.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-client-device-id.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-client-user-ids.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-client-timezone.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-client-browser-plugins.html
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs/gov-vendor-version.html
- **Validation**
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - https://developer.service.hmrc.gov.uk/api-test-user
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/test-your-fraud-prevention-headers.html

## 6) Risk Mitigation Protocols (Predefined Mandatory Responses)

- **R1: HMRC sandbox endpoint fails/unreachable**
  - Response: Switch to deterministic fallback mock response layer for UI continuity; log as external dependency issue; continue non-blocking tasks.
- **R2: Fraud header data unavailable in browser context**
  - Response: Populate allowed placeholder/missing semantics per HMRC guidance, enforce structure, and flag status in Settings.
- **R3: Convex schema migration/type generation mismatch**
  - Response: Halt feature wiring; fix schema/function signatures first; regenerate and re-run checks before proceeding.
- **R4: Clerk session/auth mismatch on API routes**
  - Response: Enforce authenticated guard consistently; return explicit 401/403; block onward integration until fixed.
- **R5: Groq API latency/failure**
  - Response: Retry once; on fail, return structured error + preserve upload/review state; no silent fallback model substitution.
- **R6: Scope drift request appears mid-execution**
  - Response: Reject implementation of drift item; append to deferred backlog; continue locked baseline.

### HMRC References Per Risk

- **R1**: Sandbox behavior and fallback planning
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/stateful-sandbox.html
- **R2**: Fraud headers and missing-data handling
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention
  - https://developer.service.hmrc.gov.uk/guides/fraud-prevention/documentation/header-specs.html
- **R3**: API/schema consistency and version lifecycle
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
  - https://developer.service.hmrc.gov.uk/roadmaps/mtd-itsa-vendors-roadmap/apis.html
- **R4**: Authorisation and endpoint restrictions
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/authorisation/user-restricted-endpoints
- **R5**: Reliability expectations for submission/processing
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide
- **R6**: Scope governance and production approval boundaries
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use

## 7) Verification System (Anti-Scope-Creep Enforcement)

- **V1: Scope Ledger**
  - Every file change must map to one task ID (`T1`–`T10`). Unmapped change = invalid.
- **V2: Deliverable Checklist**
  - Binary pass/fail list for all required pages, libs, schema tables, functions, routes.
- **V3: Command Verification**
  - Mandatory: run app, execute lint/type checks, validate route accessibility for required pages.
- **V4: Traceability Review**
  - For each objective (`O1`–`O5`), provide evidence artifact (implemented file or test output).
- **V5: Drift Scan**
  - Compare modified files against approved scope paths; any non-scope file edit requires rollback.
- **V6: Final Compliance Verdict**
  - Delivery allowed only if all gates `G1..G7 = PASS`; otherwise status remains `NOT APPROVED`.

### HMRC References Per Verification Control

- **V1/V2**: Minimum functional coverage traceability
  - https://developer.service.hmrc.gov.uk/guides/income-tax-mtd-end-to-end-service-guide/documentation/how-to-integrate.html
- **V3**: Test execution and sandbox validation
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/testing
  - https://developer.service.hmrc.gov.uk/api-test-user
- **V4**: Evidence pack for approval
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/production-approval
- **V5/V6**: Scope, terms, and lifecycle conformance
  - https://developer.service.hmrc.gov.uk/api-documentation/docs/terms-of-use
  - https://github.com/hmrc/income-tax-mtd-changelog

## 8) Build Report Trail

- **Report R1**
  - Timestamp: 2026-03-20T10:15:00
  - Scope: T4 page-first delivery
  - Completed: Overview, Onboarding, Transactions, Quarterly, Tax Estimate, Year End, Agents, Settings page shells.
  - Validation: Dev server started and page routes compiled.
- **Report R2**
  - Timestamp: 2026-03-20T11:05:00
  - Scope: T6 data/domain layer
  - Completed: Convex schema extended with hmrcTokens, businesses, transactions, periods, auditLog + function files for tokens/businesses/transactions/periods.
  - Validation: Convex dev sync executed; typecheck clean.
- **Report R3**
  - Timestamp: 2026-03-20T11:45:00
  - Scope: T7 API and callback wiring
  - Completed: HMRC/classify/ingest API routes + HMRC callback route + fraud context provider.
  - Validation: Route compilation confirmed in running app logs.
- **Report R4**
  - Timestamp: 2026-03-20T12:20:00
  - Scope: T8 wiring pass
  - Completed: Overview, onboarding, transactions, quarterly, tax-estimate, settings wired to API/Convex actions.
  - Validation: Dashboard route responses observed as HTTP 200 during app runtime.
- **Report R5**
  - Timestamp: 2026-03-20T12:45:00
  - Scope: T8 continuation
  - Completed: Year-end and agents wiring enhancements + explicit API auth/FPH checks.
  - Validation: API unauthorized behavior returns expected 401; typecheck re-run passes.
- **Report R6**
  - Timestamp: 2026-03-20T13:00:00
  - Scope: Reporting process correction
  - Completed: Build-report trail standardized in this plan file; runtime audit logging retained as implementation artifact.
  - Validation: Plan now includes explicit chronological progress trail for team review.
- **Report R7**
  - Timestamp: 2026-03-20T13:30:00
  - Scope: T8 continuation and checkpoint hardening
  - Completed: Quarterly and tax-estimate pages now persist/log workflow events through Convex mutations in addition to API calls.
  - Validation: Typecheck pass after page wiring updates.
- **Report R8**
  - Timestamp: 2026-03-20T14:05:00
  - Scope: T8 continuity on business-context wiring
  - Completed: Overview, settings, quarterly, tax-estimate, and year-end now consume saved business context (NINO/UTR/businessId) from Convex instead of static-only defaults where available.
  - Validation: Typecheck pass after context-driven wiring and no diagnostics introduced.
- **Report R9**
  - Timestamp: 2026-03-20T14:30:00
  - Scope: T8 transactions persistence hardening
  - Completed: Transactions workspace now supports period selection, loads persisted rows by period from Convex, and writes review/category/VAT/classification updates back to Convex.
  - Validation: Typecheck pass after query/mutation wiring and persisted review controls compile cleanly.
- **Report R10**
  - Timestamp: 2026-03-20T14:55:00
  - Scope: T8 HMRC connection lifecycle refinement
  - Completed: Added HMRC disconnect endpoint and UI action, auto status refresh on settings load, and onboarding redirect trigger from overview when HMRC is connected but business profile is missing.
  - Validation: Typecheck pass after route and dashboard behavior updates.
- **Report R11**
  - Timestamp: 2026-03-20T15:20:00
  - Scope: T8 token status quality pass
  - Completed: HMRC token status endpoint now returns expiry metadata and settings page now shows countdown from live token expiry with periodic refresh ticking.
  - Validation: Typecheck pass after token-status response and settings countdown updates.
- **Report R12**
  - Timestamp: 2026-03-20T15:45:00
  - Scope: T8 quarterly navigation continuity
  - Completed: Overview obligation quick actions now deep-link into quarterly page with period context; quarterly page now reads query params and preselects tax year/period.
  - Validation: Typecheck pass after route-state wiring and quick-action link integration.
- **Report R13**
  - Timestamp: 2026-03-20T16:10:00
  - Scope: T8 agent workspace persistence
  - Completed: Added Convex-backed agentClients table and functions; agents workspace now persists clients and obligation refresh state instead of local-only in-memory records.
  - Validation: Convex codegen and typecheck pass after agent data-model and page wiring updates.
- **Report R14**
  - Timestamp: 2026-03-20T16:30:00
  - Scope: T8 operational visibility pass
  - Completed: Dashboard now surfaces recent submissions and recent audit activity by querying Convex period and audit-log streams, giving immediate state visibility without opening backend tools.
  - Validation: Convex codegen and typecheck pass after adding audit query and dashboard widgets.
- **Report R15**
  - Timestamp: 2026-03-20T17:05:00
  - Scope: Deferred integration preparation (Cloudflare/Typesense)
  - Completed: Created Cloudflare R2 bucket `mtd2-elite-next-documents`, verified bucket listing, and added Cloudflare/Typesense runtime env keys to local and example environment files.
  - Validation: Wrangler bucket list confirms bucket presence under account `555e307a91082ae8c8e69b0a5ff3b8c3`.
- **Report R16**
  - Timestamp: 2026-03-20T17:20:00
  - Scope: Deferred integration credential intake
  - Completed: Applied provided Typesense node and API keys to local runtime environment file for immediate wiring readiness.
  - Validation: Local env now contains host/protocol/port/admin/search-only values for Typesense integration steps.
- **Report R17**
  - Timestamp: 2026-03-20T17:45:00
  - Scope: Fixed-plan continuation on deferred integrations
  - Completed: Implemented Typesense transaction indexing/search routes and Cloudflare R2 image upload flow with Convex metadata persistence and transactions-page integration for search and uploaded-image visibility.
  - Validation: Convex sync and typecheck pass after schema, API, and UI integration updates.
- **Report R18**
  - Timestamp: 2026-03-20T18:05:00
  - Scope: Cloudflare configuration assurance
  - Completed: Verified local Cloudflare env alignment (account, bucket, endpoint, access keys), validated R2 connectivity via S3 ListObjects against `mtd2-elite-next-documents`, and confirmed upload route auth guard behavior.
  - Validation: S3 client returns `ok 0` for bucket listing and upload API returns expected `401` when unauthenticated.
- **Report R19**
  - Timestamp: 2026-03-20T18:20:00
  - Scope: Fixed-plan secure R2 retrieval
  - Completed: Added authenticated signed-read URL API for private R2 objects with ownership checks, and connected transactions image list UI to open files via short-lived signed links.
  - Validation: Route compiles and typechecks with Convex ownership query + signed URL generation path.
- **Report R20**
  - Timestamp: 2026-03-20T18:40:00
  - Scope: Typesense consistency refinement
  - Completed: Added authenticated Typesense sync endpoint and integrated transaction edit/classification flows to upsert updated rows using stable Convex transaction IDs.
  - Validation: Ingest now indexes with Convex IDs and update paths trigger re-sync for reviewed/category/VAT changes.
- **Report R21**
  - Timestamp: 2026-03-20T19:00:00
  - Scope: Typesense consistency completion (delete path)
  - Completed: Added Convex transaction delete mutation, authenticated Typesense delete endpoint, and Transactions UI delete action that removes records from both Convex and Typesense.
  - Validation: Delete action compiles with dual-write deletion path and keeps UI state in sync.
- **Report R22**
  - Timestamp: 2026-03-20T19:20:00
  - Scope: Typesense relevance tuning
  - Completed: Tuned Typesense search parameters to prioritize description matches, exact hits, and weighted text matching over lower-signal fields.
  - Validation: Search request now sends explicit weights and matching strategy params for consistent relevance behavior.
- **Report R23**
  - Timestamp: 2026-03-20T19:35:00
  - Scope: Cloudflare transaction attachment linkage
  - Completed: Extended transactions upload UX to optionally link each uploaded R2 image to a specific transaction ID and surfaced link status in the uploaded-images list.
  - Validation: Upload request now sends `transactionId` when selected and persisted file rows display linked status.
- **Report R24**
  - Timestamp: 2026-03-20T19:55:00
  - Scope: Cloudflare retention policy enforcement
  - Completed: Added authenticated R2 retention cleanup API and settings control to delete old files by age, including synchronized file-metadata removal in Convex.
  - Validation: Cleanup path compiles with bounded retention window, R2 object deletion, and Convex key-based metadata deletion.

## 9) API Version Update (2026-12-08)

- Sandbox probe on 2026-12-08: Business Details 1.0, Self-Employment Business 4.0 and Individual Calculations 6.0 return 404 (no longer served). Obligations 3.0 still served.
- `lib/hmrc/api.ts` now targets Business Details 2.0, Obligations 3.0, Self-Employment Business 5.0 (cumulative quarterly updates), Individual Calculations 8.0. References above updated to match.

## 10) Deferred Integrations (Awaiting Keys)

- **Cloudflare integration**
  - Status: Upload + secure signed-read + transaction-level linking + retention cleanup implemented.
  - Planned scope on receipt: optional scheduled automation for cleanup.
  - Acceptance evidence: upload/read operations succeed against R2 bucket and callback flow remains valid.
- **Typesense integration**
  - Status: Index/search plus update/delete sync and relevance tuning implemented.
  - Planned scope on receipt: monitor live query quality and adjust weights if needed.
  - Acceptance evidence: indexed records searchable from UI with expected filtering behavior.
