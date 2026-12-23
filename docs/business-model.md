# Northstar Travel – Business Model

A working model of who we serve, what we sell, how they pay, and how we measure it.
Keep this file updated as the business evolves; the website reads its configuration from
`@northstars/travel-core` (payment policy, seasons) and the booking wizard (currency).

## 1. Customer segments

| Segment | Share (guess) | What they want | How they pay |
| --- | --- | --- | --- |
| Families | 45% | Clear inclusions, child pricing, halal guarantees, safety | Deposit + balance; card or FPX |
| Honeymooners | 20% | Premium feel, privacy, fast confirmation | Deposit; card |
| Groups / companies | 15% | Invoices, per-person pricing, one contact | Invoicing; bank transfer |
| Older travellers | 12% | A human on the phone, no forms | Phone booking, office visit, bank transfer |
| Returning customers | 8% | Speed and trust | Any |

## 2. Package ladder

Every destination now carries a mix of **entry products** (low-ticket, trust-building)
and **core packages** (multi-day). The RM 10 "باقة الاستكشاف" trial product is kept
unchanged as a symbolic first step.

**Entry products** (low price point, designed to convert researchers into leads):
- KL City Day Tour – RM 180 / person
- Airport Transfer (KLIA↔hotel) – RM 150 / car
- Langkawi 3-Day Escape – RM 1,200 / two persons
- Bangkok 4-Day Quick Escape – RM 2,200 / two persons
- Bali 4-Day Quick Escape – RM 2,400 / two persons
- Singapore 3-Day City Break – RM 1,800 / two persons
- Cappadocia 4-Day Tour – RM 3,200 / two persons

**Core packages** per destination: 7-day / 8-day / 10-day durations.

The rational upgrade within each destination is **tiers**:

- **Essential** – 3-star stays, shared transfers, classic tours
- **Comfort** – 4-star stays, private car, selected dinners (current default)
- **Premium** – 5-star stays, private guide, upgraded experiences

Plus **add-ons** priced separately and shown as checkboxes in the booking wizard:
- Travel insurance (RM 120/person)
- Room upgrade (RM 200/night)
- Airport Fast Track (RM 80/direction)
- Photographer session (RM 350)
- Extra eSIM / SIM (RM 50)

Implementation: add cards to `index.html` – the wizard reads the package list from
the cards automatically, and new Payment Links can be mapped per package in
`PAYMENT.links.byPackage`.

## 3. Pricing policy

- Base currency **MYR**; SAR shown for convenience (approximate rate, display only).
- **Seasonal multipliers** (Christmas/New Year +30%, Eid +25%, Malaysian school
  holidays +15%) applied by travel date – configured in `SEASONS` in `booking.js`.
- Seasonal dates can never be paid with a fixed-amount Stripe link (the link amount
  would be stale) – those orders route to WhatsApp for a manual quote.
  *Next step: replace fixed links with dynamic Stripe Checkout Sessions via the
  Worker so peak-season traffic can pay online.*
- Prices are per two travellers; child pricing is a planned add-on.

## 4. Payment schemes

Two independent choices in the review step:

**Plan**
- Full payment
- Deposit (default 20%, per-package override possible in `PAYMENT.packageSchemes`)
- Installments (3 payments via Stripe Invoicing, minimum total configured)

**Channel**
- Online now – Stripe Payment Link (FPX or card), one link per package and mode
- Bank transfer – Maybank; details filled in `PAYMENT.bank`
- Phone / office visit – for customers who prefer a human

Stripe Invoicing covers corporate clients and installment plans. Every order gets a
booking reference (`NS-YYMMDD-XXX`) that is attached to Stripe payments via
`client_reference_id` for reconciliation.

## 5. Channels

- Website (this site) – discovery + self-service booking
- WhatsApp Business – staffed; the main conversational channel
- Phone – staffed for older customers
- Email – `sales@` (new business), `contact@` (general), `info@` (admin)
- Office – KLCC Tower, Kuala Lumpur

## 6. Trust levers

- Live Stripe checkout (PCI-compliant, FPX + cards)
- Clear terms, privacy policy and refund policy (link them in the checkout)
- Real address, phone and staffed WhatsApp
- Reviews / traveller stories on the site
- MOTAC licence number **once the real number is available** (never a placeholder)

## 7. Metrics to watch

- Wizard completion rate (started → submitted)
- Deposit vs full-payment mix
- Channel mix (online / transfer / phone)
- Seasonal demand vs capacity
- WhatsApp response time and conversion
- Repeat customers

## 8. Roadmap

1. Configure the real Maybank account details and deposit policy per package
2. Create the Stripe invoice templates for installments and corporate clients
3. Add package tiers (Essential / Comfort / Premium) and add-ons – **done (cards + wizard checkboxes)**
4. Add free quote lead form (`/api/lead`) + marketing opt-in – **done**
5. Add MOTAC licence number once issued (never a placeholder)
6. Replace fixed Stripe Payment Links with dynamic Checkout Sessions for peak season
7. Arabic/English/Malay SEO pages (`/en/`, `/ms/`)
8. Meta/TikTok/Google pixels + retargeting campaigns
9. Travel insurance resale partnership (commission stream)
10. Referral program and gift cards
