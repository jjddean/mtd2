# HMRC sandbox test evidence — MTD Income Tax (in-year, self-employment)

Plan item 2b. Every HMRC endpoint MTD2 uses, tested in the HMRC sandbox (`test-api.service.hmrc.gov.uk`)
with an HMRC test user, through MTD2's own server routes with fraud prevention headers attached.

- Test user: NINO LC021386A (HMRC sandbox test individual), self-employment business X7IS64714695213
- Connection method: WEB_APP_VIA_SERVER
- Last full run: 2026-12-27 (sandbox journey, all steps passed)

## In-year product endpoints

| API | Version | Endpoint | How tested | Result | HMRC reference (last run) |
|---|---|---|---|---|---|
| Business Details | 2.0 | GET `/individuals/business/details/{nino}/list` | Onboarding and sandbox journey | Business X7IS64714695213 returned | — |
| Obligations | 3.0 | GET `/obligations/details/{nino}/income-and-expenditure` | Overview screen, both tax years | HMRC answered NO_OBLIGATIONS_FOUND for this test business; shown as an empty list | — |
| Self-Employment Business | 5.0 | PUT `/individuals/business/self-employment/{nino}/{businessId}/cumulative/{taxYear}` | Quarterly screen (Q2 2025-26) and sandbox journey | Accepted | cefaaeaf-939a-45ba-93d5-0ea155906c10 (journey), e92c3473-3717-421e-b731-6cec2b9838b1 (screen) |
| Individual Calculations | 9.0 | POST `/individuals/calculations/{nino}/self-assessment/{taxYear}/trigger/in-year` | Tax estimate screen and sandbox journey | Calculation returned | calculation c75dbb53-6237-49e2-b05a-60ef221f0260 |
| Individual Calculations | 9.0 | GET `/individuals/calculations/{nino}/self-assessment/{taxYear}/{calculationId}` | Tax estimate screen and sandbox journey | Figures displayed | — |

Rule checked: after Q2 was sent, re-sending Q1 was rejected by HMRC with
RULE_SUBMISSION_END_DATE_CANNOT_MOVE_BACKWARDS (cumulative updates cannot move back). MTD2 shows HMRC's message.

## Sandbox-only (year end — not part of the in-year product, hidden in production)

| API | Version | Endpoint | Result | HMRC reference (last run) |
|---|---|---|---|---|
| Self-Employment Business | 5.0 | PUT `.../annual/{taxYear}` | Accepted | 1e230fee-1336-4f42-b990-a21fc16b7ede |
| Individual Calculations | 9.0 | POST `.../trigger/intent-to-finalise` | Calculation returned | c75dbb53-6237-49e2-b05a-60ef221f0260 |
| Individual Calculations | 9.0 | POST `.../{calculationId}/final-declaration` | Accepted | c1495787-3d8c-4923-9a70-ac7386db8ec3 |
| Self Assessment Test Support | 1.0 | POST `/individuals/self-assessment-test-support/business/{nino}` | Test business created | — |

## Fraud prevention headers

Built to HMRC's WEB_APP_VIA_SERVER specification (`lib/hmrc/fraud-headers.ts`, `lib/hmrc/route-helpers.ts`).
Sent on every call above. Not yet checked with HMRC's Test Fraud Prevention Headers API.

| Header | Status |
|---|---|
| Gov-Client-Connection-Method, -Browser-JS-User-Agent, -Device-ID, -Screens, -Timezone, -Window-Size, -User-IDs, -Public-IP-Timestamp | Sent |
| Gov-Vendor-Product-Name, -Version | Sent |
| Gov-Client-Public-IP | Sent when the request comes from a public address (not on localhost) |
| Gov-Vendor-Public-IP, Gov-Vendor-Forwarded | Sent when deployed (server's public address); not available on localhost |
| Gov-Client-Public-Port | Not collectable on the hosting platform |
| Gov-Client-Multi-Factor | No multi-factor sign-in in use |
| Gov-Vendor-License-IDs | No licences |

## How to re-run

Sandbox journey: Dashboard → Sandbox journey → Run (sandbox only). It runs every step above in order and
reports HMRC's response for each.
