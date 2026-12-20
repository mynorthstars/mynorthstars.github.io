# PENDING.md – Open tasks for Northstar Travel

> **For AI assistants:** read this file at the start of every session (see `agent.md`).
> Complete what you can, then move finished items to the "Completed" section with the date.
> Never delete an item without recording why.
>
> **For the owner:** each item says exactly what is needed and who can do it.

Last updated: 2026-12-21

---

## 🔴 Waiting on owner input (blocking automation)

### 0. Resend domain verification (email sending)
- **Done:** Resend API key in Credential Manager (`resend_api`) + KV `config:resend_key`;
  DNS records added to Cloudflare and publicly propagated (checked via Google DNS):
  TXT `resend._domainkey`, CNAME `rsend` → rsend-apne1.forge.rmta.net,
  CNAME `send` → send.forge.rmta.net (both DNS-only); `config:email_from` =
  `Northstar Travel <reports@northstars.my>`; `config:report_email` = the 9
  recipients (abdulrahman, ahmed, maryam, yusof, team, sales, info, contact
  @northstars.my + northstar20251@gmail.com).
- **Blocked by:** Resend has not verified the domain yet (API returns 403
  "domain is not verified").
- **Owner step:** open resend.com/domains and click **Verify** on northstars.my
  (or wait for the automatic check).
- **AI step after verification:** re-run `POST /api/reports/run` with the admin
  token and confirm `email sent: True`; then mark this item complete.

### 1. CallMeBot API key (personal WhatsApp sending)
- **Goal:** the 21:00 Malaysia-time daily report arrives on WhatsApp without Meta approval.
- **Owner steps:**
  1. Save WhatsApp contact **+34 644 51 95 23**.
  2. Send it: `I allow callmebot to send me messages`
  3. You receive an **API key** in the reply.
  4. Give the API key (and the receiving phone number) to the AI assistant.
- **AI steps when received:** store in Cloudflare KV `northstar-orders`:
  - `config:callmebot_key` = API key
  - `config:admin_phone` = receiving number, country code, no `+` (e.g. `601157829925`)
  - No redeploy needed (Worker reads KV at run time).
- **Code ready:** `sendCallMeBot()` in `workers/northstar-api/worker.mjs`.

### 2. WhatsApp Cloud API credentials (official business sending)
- **Goal:** official messages from the business number (also enables customer notifications later).
- **Owner steps:** create a Meta app → WhatsApp product → get **Phone number ID** and a
  permanent **System User token** → create an approved **message template**
  (3 body variables for the daily report).
- **AI steps when received:** store in KV:
  - `config:whatsapp_token`, `config:phone_number_id`, `config:admin_phone`
  - `config:whatsapp_template` = approved template name
- **Code ready:** `sendWhatsApp()` – runs in parallel with CallMeBot when both exist.

---

## 🟡 Owner-only (business/legal/accounts)

### 3. MOTAC licence number
- **Owner:** obtain the Malaysian travel-agency licence.
- **AI:** add the real number to the footer (`index.html`) and terms once issued.
- **Never** use a placeholder number.

### 4. Affiliate accounts (Booking.com / Klook / Agoda)
- **Owner:** register affiliate accounts and get IDs.
- **AI:** paste IDs into the marked `AFFILIATE SLOT` comments in `travel-guide.html`.

### 5. Marketing pixel IDs
- **Owner:** create Meta Pixel / Google Tag.
- **AI:** fill `metaPixelId` / `googleTagId` in `window.NorthstarAnalytics` (`index.html`).

### 6. Google Business Profile
- **Owner:** create the listing for the KLCC office, start collecting reviews.
- **AI:** add the review link to the footer and post-trip messages.

### 7. Real photos & reviews
- **Owner:** provide photos of real trips, guides and the team; real customer reviews.
- **AI:** replace stock images, replace initials-avatars with real testimonials.

---

## 🟢 AI-doable (no owner input needed yet)

### 8. Verify the nightly cron report runs
- Cron `0 13 * * *` is configured on `northstar-api`.
- **AI:** after 21:00 MYT, check `GET /api/reports?token=...` – a stored report marked
  `sendNote` should exist. If not, investigate the Worker logs (Cloudflare dashboard).

### 9. More Arabic SEO guide pages
- **AI:** add articles (halal restaurants, family itinerary, visa guide, honeymoon in
  Langkawi) like `travel-guide.html`, linked from the footer and `sitemap.xml`.

### 10. Static EN/MY pages for SEO (`/en/`, `/ms/`)
- **Why:** current translations are client-side; search engines index Arabic only.
- **AI:** generate static per-language pages when content stabilizes.

---

## ✅ Completed

| Date | Item |
| --- | --- |
| 2026-12-21 | Cron trigger `0 13 * * *` (21:00 MYT) configured via API |
| 2026-12-21 | Funnel tracking + daily reports + admin reports table |
| 2026-12-21 | Admin token moved out of the public repo into KV |
| 2026-12-20 | 12 live Stripe Payment Links for entry packages + deposits |
| 2026-12-20 | Extra services section (16 services, 6 bookable online) |
| 2026-12-20 | New logo, visitor counter, quote lead form, add-ons, i18n completeness |
