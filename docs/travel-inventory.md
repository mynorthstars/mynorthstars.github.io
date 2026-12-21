# NorthStar Travel – Legacy Functionality Inventory (Phase 4 baseline)

Reference implementation: the live static Travel site in this repository
(`index.html`, `assets/js/*`, `assets/i18n/*`, `workers/northstar-api`).
Recorded before any Travel migration work. Nothing here is changed yet.

Baseline regression suite: `e2e/legacy/travel-baseline.spec.ts` (Playwright,
project `legacy`, served locally from the repository root).

## 1. Pages and URLs

| URL | File | Role |
| --- | --- | --- |
| `/` | `index.html` | Travel home + packages + wizard + quote form |
| `/travel-guide.html` | `travel-guide.html` | SEO guide, affiliate slots |
| `/booking-confirmed.html` | `booking-confirmed.html` | Stripe return, session verification, `noindex` |
| `/privacy.html`, `/terms.html` | legal pages | Policies |
| `/admin.html` | `admin.html` | Token-gated operations dashboard |
| `/group.html` | `group.html` | Group structure |
| `/ecommerce/`, `/ventures/` | business pages | Sibling businesses |
| `/products.html`, `/partnership.html` | redirects | → `/ecommerce/`, `/ventures/` |
| `/api/*` | Cloudflare Worker | Orders, leads, analytics, reports, admin |

SEO: title + description + canonical + Open Graph/Twitter, JSON-LD `TravelAgency`,
`robots.txt`, `sitemap.xml` (7 URLs).

## 2. Package catalogue (26 bookable products)

Prices are MYR per the card `data-myr` (per two travellers unless stated).
"Fixed link" = Stripe Payment Link in `booking.js` → `PAYMENT.links.byPackage`.

| ID | Title | Cities | MYR | Fixed link |
| --- | --- | --- | ---: | --- |
| malaysia-0 | 7 days / 6 nights | Selangor · Penang · Kuala Lumpur | 4,900 | full + deposit |
| malaysia-1 | 8 days / 7 nights | Selangor · Langkawi · Kuala Lumpur | 5,900 | full + deposit |
| malaysia-2 | 10 days / 9 nights | Selangor · Langkawi · Penang · Kuala Lumpur | 7,900 | full + deposit |
| malaysia-3 | Kuala Lumpur day tour | Petronas Towers · Batu Caves · Merdeka Square | 180 | full |
| malaysia-4 | Airport meet & greet | KLIA / KLIA2 · KL hotel | 150 | full |
| malaysia-5 | Langkawi escape 3d/2n | Langkawi · Penang beach · Sky Bridge | 1,200 | full + deposit |
| malaysia-6 | Discovery package | Symbolic first trip plan | 10 | full |
| thailand-0 | 7 days / 6 nights | Bangkok · Phuket | 5,199 | full + deposit |
| thailand-1 | 8 days / 7 nights | Bangkok · Phuket · Krabi | 5,999 | full + deposit |
| thailand-2 | 10 days / 9 nights | Bangkok · Phuket · Krabi · Chiang Mai or Koh Samui | 9,599 | full + deposit |
| thailand-3 | Bangkok quick escape 4d/3n | Bangkok · floating markets · temples | 2,200 | full + deposit |
| indonesia-0 | 7 days / 6 nights | Jakarta · Bali | 5,299 | — (dynamic checkout) |
| indonesia-1 | 8 days / 7 nights | Jakarta · Bali · Puncak | 6,199 | — (dynamic checkout) |
| indonesia-2 | 10 days / 9 nights | Jakarta · Bali · Puncak · Bandung | 8,599 | full + deposit |
| indonesia-3 | Bali quick escape 4d/3n | Bali · Ubud · Kuta · Uluwatu | 2,400 | full + deposit |
| singapore-0 | Singapore 5d/4n | Singapore | 5,699 | full + deposit |
| singapore-1 | Singapore city break 3d/2n | Singapore | 1,800 | full + deposit |
| turkey-0 | Istanbul | Istanbul | 4,799 | full + deposit |
| turkey-1 | Trabzon | Trabzon | 4,799 | full + deposit |
| turkey-2 | Cappadocia 4d/3n | Cappadocia · balloons · Göreme | 3,200 | full + deposit |
| services-0 | Halal food tour | Kuala Lumpur · Arabic guide | 250 | full |
| services-1 | Private driver for a day | Kuala Lumpur and around | 300 | full |
| services-2 | Custom trip planning | Via WhatsApp | 199 | full |
| services-3 | Internet eSIM | Instant digital delivery | 50 | full |
| services-4 | Travel insurance – 30 days | Per traveller | 120 | full |
| services-5 | Female-only tour guide | Kuala Lumpur and around | 450 | full |

## 3. Pricing engine (`booking.js`)

- Base price comes from the rendered card (`data-myr`) – the cards are the single source of truth.
- **Seasonal rules** (`SEASONS`, first match wins):
  - `12-15 → 01-10` (wraps New Year) ×1.30 – "موسم الذروة – كريسماس ورأس السنة"
  - `2027-03-18 → 2027-03-25` ×1.25 – "عيد الفطر" (pinned dates, updated yearly)
  - `05-25 → 06-10` ×1.15 – "عطلة المدارس في ماليزيا"
  - Seasons apply only when base ≥ 50 and the product is not a standalone service.
- **Total** = round₁₀(base × season + add-ons). Add-ons: insurance 120, room upgrade 200, fast track 80, photographer 350, eSIM 50.
- **Deposit** = round₁₀(total × rate), default rate 20%, per-package override supported.
- **Installments**: enabled, 3 payments, minimum total 3,000 (Stripe invoicing).
- **Currency**: MYR base, display-only SAR ×0.85 and USD ×0.226; cents kept below 10; labels translated; real charges always MYR.
- **Reference**: `NS-YYMMDD-XXX` (YY MM DD + 3 base-36 chars), attached to Stripe as `client_reference_id`.
- The Worker repeats the seasonal logic for dynamic checkout (`inDateRange`) – the two implementations must stay in sync (differential tests in `@northstars/travel-core`).

## 4. Booking wizard (4 steps)

1. **Package** – 26 options + visual package cards, preselected first package.
2. **Details** – travel date (required, minimum today), guests select, notes.
3. **Your details** – name, phone, email (all required, native validation), marketing opt-in.
4. **Review** – summary rows, payment plan radio (full / deposit / installments), payment channel (online / transfer / call), add-ons checkboxes, bank details when transferring, consent checkbox, submit.

Behaviour: draft persisted in `sessionStorage`, completed steps clickable, validation errors in `#wizError`, success screen with reference, WhatsApp confirmation link and optional Stripe pay button. Orders also appended to `localStorage['northstar-orders']`.

## 5. Payment handoff

1. Fixed Stripe Payment Link when one exists and the price is not seasonal and the deposit matches the link amount → opens `buy.stripe.com` with `client_reference_id` + `prefilled_email`.
2. Otherwise dynamic Checkout Session via `POST /api/checkout` (Worker reads the price map and Stripe key from KV) → same reference.
3. Otherwise WhatsApp message to `+60 11-5782 9925` with the full order.
4. Stripe webhook records paid orders in KV; `booking-confirmed.html` verifies `?session_id=` against `GET /api/order/session/:id`.

## 6. WhatsApp interactions

- Order message: greeting, reference, package, cities, date, guests, name, phone, email, notes, season, add-ons, totals, plan, channel, marketing opt-in.
- Quote form message: name, phone, email, destination, notes, opt-in.
- Direct links: header, hero, package cards, contact card.

## 7. Quote form

Fields `qName`, `qPhone`, `qEmail`, `qDest`, `qNotes`, `qMarketing`, honeypot `qCompany`.
Validation: name ≥ 2 chars; phone 7–15 digits after stripping spaces/`-().+`; email regex. Sends `POST /api/lead`, then always opens WhatsApp so a lead is never lost.

## 8. Internationalisation

- Arabic is the source; EN/MS dictionaries (421 keys each) keyed by the Arabic string.
- Translates text nodes, `placeholder`, `aria-label`, `title`, `alt`, document title and meta description.
- Persists in `localStorage['northstar-locale']`, flips `dir` per locale.
- Language switcher built from the locale registry (ar/en/ms).

## 9. Navigation and sections

Header nav: الرئيسية · وجهاتنا · باقات السفر · خدماتنا · لماذا نحن؟ · اتصل بنا + Book now.
Sections: hero + search widget, destinations (4), services/value prop (4), packages (5 country tabs), extra services (16), trust/why-us, testimonials, FAQ (accordion), quote form, booking wizard, contact cards, footer (group links, visitor counter, legal links).

## 10. Worker / API endpoints

`POST /api/stripe-webhook`, `GET /api/order/:ref`, `GET /api/order/session/:id`,
`GET /api/admin/orders?token=`, `POST /api/event/:name`, `POST /api/lead`,
`POST /api/visit`, `GET /api/visitors`, `POST /api/track`, `GET /api/stats`,
`GET /api/reports?token=`, `POST /api/reports/run?token=`, `POST /api/checkout`,
cron `0 13 * * *` (daily report).

## 11. Baseline regression coverage

Covered by `e2e/legacy/travel-baseline.spec.ts`:
catalogue count + exact prices, country tabs, currency conversion, wizard step
validation, seasonal total, deposit + add-ons, fixed Stripe link + reference
format, WhatsApp fallback message, quote-form validation, language switching +
persistence, SEO metadata, all public URLs + redirects.

Not covered automatically (documented, verified manually or by mocks):
real Stripe payment completion, webhook delivery from Stripe, WhatsApp/email
sending, admin token login, Google Fonts availability, Cloudflare-specific
headers and routing.

## Catalogue model in the new platform

`apps/web/src/catalogue/index.ts` is the single source of truth:

| Export | Meaning |
| --- | --- |
| `PACKAGES` | 20 travel package products across 5 countries |
| `SERVICES` | 16 service products: 6 fixed-price bookable + 10 on request |
| `CATALOGUE` | All 36 products (`PACKAGES` + `SERVICES`) |
| `BOOKABLE_PRODUCTS` | The 26 bookable products (20 packages + 6 fixed-price services) |
| `PAYMENT_LINKS` | Exact legacy Stripe Payment Links per product/mode |
| `PACKAGE_TYPES` | Unique package titles used by the homepage search |

Prices are MYR. Every calculation (seasonality, deposits, installments,
currency display, references) lives in `@northstars/travel-core`.
