# NorthStar Travel – Booking Wizard Specification (legacy reference)

Status: Phase 4.6 baseline · Source of truth: `index.html` (#book) + `assets/js/booking.js` (910 lines) + `assets/js/site.js` (currency) as they exist today. The legacy implementation is authoritative; this document records its behaviour before the React port.

## 1. Steps and stepper

| Step | Title | Panel |
| --- | --- | --- |
| 1 | الباقة | package select + package cards + package info |
| 2 | التفاصيل | travel date, guests, notes |
| 3 | بياناتكم | name, phone, email |
| 4 | المراجعة | summary, payment plan, channel, add-ons, consent, marketing |

- Stepper `#wizardStepper [data-step]`: shows number or ✓ for completed steps; only **earlier** steps are clickable (`target < state.step`).
- Header: `جاهزون لرحلتكم القادمة؟`, `احجزوا رحلتكم في أربع خطوات`, subtitle, payment-methods ribbon.

## 2. Fields

| Field | ID | Type | Required | Default | Validation |
| --- | --- | --- | --- | --- | --- |
| Package | `wizPackage` | select (sr-only) | yes | first package | must have a value |
| Package cards | `wizPackageCards` | buttons | – | – | mirrors select |
| Package info | `wizPackageInfo` | display | – | – | title, cities, price, season badge |
| Travel date | `wizDate` | date | yes | '' | not empty, `>= min` (today) |
| Guests | `wizGuests` | select | no | first option | – |
| Notes | `wizNotes` | textarea | no | '' | – |
| Name | `wizName` | text | yes | '' | native required |
| Phone | `wizPhone` | tel | yes | '' | native required, `pattern [\d\s+()-]{7,}` |
| Email | `wizEmail` | email | yes | '' | native required + email |
| Consent | `wizConsent` | checkbox | yes | unchecked | must be checked to submit |
| Marketing | `wizMarketing` | checkbox | no | unchecked | – |

Conditional display:
- `searchContext` appears after a hero search with the criteria.
- Season label in the package info and in the review when a seasonal rule matches.
- Payment options, add-ons and bank details are rendered inside the review (`wizSummary`).
- Bank details only when channel = transfer and `PAYMENT.bank.accountNumber` is set.
- Deposit radio only when deposit ≥ 1; installments only when the scheme allows and the total ≥ minimum.
- The submit label is `ادفع الآن` for online full/deposit, otherwise `تأكيد الطلب`.

## 3. Add-ons (step 4)

| ID | Label | Price MYR | Note |
| --- | --- | ---: | --- |
| insurance | تأمين سفر | 120 | لشخص واحد، 30 يومًا |
| room-upgrade | ترقية الغرفة | 200 | لليلة واحدة |
| fast-track | Fast Track المطار | 80 | لكل اتجاه |
| photographer | مصور فوتوغرافي | 350 | جلسة ساعتين |
| esim | شرائح إنترنت إضافية | 50 | لجهاز إضافي |

## 4. Payment plans and channels

- Plan: `full` (100%), `deposit` (default 20%, per-package override), `installments` (3 payments, minimum total 3,000, Stripe invoicing).
- Channel: `online` (Stripe now), `transfer` (Maybank details shown), `call` (phone/office).
- Hints per channel; payment-method badges; MYR note when the display currency differs.

## 5. Pricing pipeline

1. Base = card `data-myr`.
2. Season = first matching rule in `SEASONS` (only when base ≥ 50 and not a service).
3. Total = round₁₀(base × season + add-ons).
4. Deposit = round₁₀(total × rate).
5. Display conversion via `site.js` rates (MYR 1 · SAR 0.85 · USD 0.226); charges are always MYR.
6. Summary rows: package, cities, date, season (when any), guests, name, phone, email, notes (optional), estimated price, today's amount, add-ons total.

## 6. Navigation

- `التالي`: validates the current step (`validateStep`), sets `started` (tracking `wizard_start`), advances, tracks `wizard_step_N`.
- `السابق`: returns one step, clears the error.
- Stepper click: only to completed steps.
- Errors show in `#wizError` (role alert); step 3 uses native `reportValidity()`.
- Package change re-renders the cards and the info; date change re-renders the season info.

## 7. Submission, reference and handoff

On submit (step 4, consent checked):
1. `ref = NS-YYMMDD-XXX` (date + 3 base-36 chars, uppercased).
2. Message built with greeting, ref, package, cities, date, guests, name, phone, email, notes, season, add-ons, totals, plan, channel, marketing.
3. `online && !installments`:
   - fixed link (`<pkg>:<mode>` → `<pkg>` → generic `full/deposit`) only when no season and (deposit rate = 20% or full) → open with `client_reference_id` + `prefilled_email`;
   - else `POST /api/checkout` (Worker) → open the returned URL, else WhatsApp.
4. Other cases → WhatsApp with the message.
5. Order appended to `localStorage['northstar-orders']`; draft cleared; success panel shown with the ref, the WhatsApp follow-up and the pay button when a link exists.

**Confirmation states:** the success panel means *request received / payment pending*. A paid state is only shown by `booking-confirmed.html`, which verifies `?session_id=` against `GET /api/order/session/:id` (authoritative Worker/KV). The wizard never claims a payment succeeded.

## 8. Draft persistence

`sessionStorage['northstar-booking-draft']` stores the whole state object on every change (`syncState`), restored on load (package, date, guests, notes, name, phone, email, plan, channel, add-ons, marketing). Orders go to `localStorage['northstar-orders']` (ref, date, package, name, amount, add-ons).

## 9. Language and currency

- `langchange` → re-populate the package select, info and summary, re-label the submit.
- `currencychange` → same for prices.
- Dictionaries: 421 keys at baseline (Arabic source keys), EN/MS.

## 10. Behavioural quirks to preserve or consciously change

- The package list is read from the rendered cards, including the services grid.
- The success panel appears even when the Stripe window is blocked (handoff attempted).
- No duplicate-submission guard exists in the legacy (clicking twice creates two refs) – the migration will add a guard and document it.
- The legacy always opens WhatsApp after the quote form, whatever the API result.
- The dynamic checkout path opens `about:blank` first to survive popup blockers.

## 11. Parity test matrix (legacy baseline, e2e/legacy)

Covered before the port: empty/invalid/valid submissions per step, conditional fields, back/forward, stepper limits, add-ons, plan, channel, pricing (base/season/deposit), draft persistence, reference format, review summary, Stripe/WhatsApp handoff (intercepted), consent, package preselection from a card.
