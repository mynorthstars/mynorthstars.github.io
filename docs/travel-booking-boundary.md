# Travel Booking – Interface Boundary for Phase 4.6

Status: Phase 4.5 record. The wizard UI is **not** rebuilt yet; this document
fixes the inputs and outputs so Phase 4.6 can build it without duplicating
business logic.

## Already in place

| Concern | Where |
| --- | --- |
| Product catalogue (20 packages, 16 services, exact Stripe links) | `apps/web/src/catalogue/index.ts` |
| Pricing, seasonality, deposits, installments, currency, references | `@northstars/travel-core` |
| Selected package + search query (+ travel date) in the URL | `TravelSearchProvider` (`?dest&date&guests&type&package`) |
| Display currency | `CurrencyProvider` (`MYR`/`SAR`/`USD`, display only) |
| Translations (AR source keys, EN/MS dictionaries) | `@northstars/i18n` |

## Inputs the wizard will consume

```ts
import { PACKAGES, SERVICES, productById, PAYMENT_LINKS, WHATSAPP } from '@/catalogue';
import {
  quote,            // { base, date, addonTotal, isService } → { total, season, addonTotal }
  depositAmount,    // (total, rate) → rounded deposit
  resolveScheme,    // (packageId) → { depositRate, installments, installmentMonths, installmentMin }
  canUseInstallments,
  convert, formatAmount, CURRENCY_LABELS,   // display currency
  makeReference,    // () → 'NS-YYMMDD-XXX'
  resolvePaymentLink // (links, packageId, 'full' | 'deposit') → Stripe URL or ''
} from '@northstars/travel-core';
```

URL state (`TravelSearchProvider`): `query` (`dest/date/guests/type`) and
`selectedPackageId`; `selectPackage(id)` and `setQuery(...)` persist to the URL.
Currency comes from `CurrencyProvider` and never changes the MYR commercial price.

## Outputs the wizard must produce

1. **Order state** – package id, travel date, guests, name, phone, email,
   notes, add-ons, `payMode` (`full` | `deposit` | `installments`),
   `payChannel` (`online` | `transfer` | `call`), marketing opt-in.
2. **Quote** – seasonal total via `quote()`, deposit via `depositAmount()`,
   installments only through `canUseInstallments()`.
3. **Reference** – `makeReference()` (`NS-YYMMDD-XXX`), attached to Stripe as
   `client_reference_id` and shown on the success screen.
4. **Payment handoff** –
   fixed Payment Link (`resolvePaymentLink`) with `client_reference_id` and
   `prefilled_email`; otherwise `POST /api/checkout` (Worker) with the same
   reference; otherwise the WhatsApp message.
5. **WhatsApp message** – the legacy field list (greeting, reference, package,
   cities, date, guests, name, phone, email, notes, season, add-ons, totals,
   plan, channel, marketing opt-in).
6. **Persistence** – draft in `sessionStorage['northstar-booking-draft']`,
   submitted orders in `localStorage['northstar-orders']` (same keys as the
   legacy), reference kept in the URL.
7. **Success screen** – reference, WhatsApp follow-up link, optional Stripe pay
   button (same behaviour as `renderSuccess()` in the legacy module).

## API contract (must not change)

`POST /api/checkout` · `POST /api/lead` · `GET /api/order/:ref` ·
`GET /api/order/session/:id` · `POST /api/stripe-webhook` ·
`/booking-confirmed.html?session_id={CHECKOUT_SESSION_ID}`.

## Rules that must be preserved

- Step 1 package required; step 2 date required, not in the past; step 3 name,
  phone, email required (native validation); step 4 consent required.
- Seasonal quote: base ≥ 50 and not a service; first matching rule wins.
- Deposit rounded to 10; installments need the package scheme and minimum.
- Fixed link only when no season applies and the deposit is exactly 20%.
- Never charge in a display currency – Stripe always charges MYR.

## Verification plan for 4.6

- Reuse `e2e/legacy/travel-baseline.spec.ts` as the functional reference.
- Add wizard parity tests (same inputs → same totals, payment URL, WhatsApp
  message, reference format) before replacing the legacy section.
- Real Stripe payment completion stays untested unless test-mode credentials
  are provided by the owner.
