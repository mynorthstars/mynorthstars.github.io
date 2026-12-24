# USED_SERVICES.md – Every service this project depends on

> Keep this list current whenever a service is added or removed.
> **Never write secrets here** – only *where* they are stored.
> For AI assistants: this file + `agent.md` + `PENDING.md` are the project memory.

Last updated: 2026-12-23

---

## Core infrastructure

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **GitHub** (`mynorthstars/mynorthstars.github.io`) | Code repository | Windows Credential Manager `git:https://github.com` | ✅ Active | Free |
| **Cloudflare** (account `northstars.my`) | DNS for northstars.my, proxy/CDN, security headers, **Pages** (`northstars-my` – hosts the Next.js site at northstars.my), **Workers** (`northstar-api`: orders, leads, tracking, reports, admin, staff chat/calls), **Workers KV** (`northstar-orders`), **D1** (`northstar-admin`), **Cron Trigger** (`0 13 * * *` = 21:00 MYT daily report), **Realtime TURN** (staff calls), workers.dev subdomain `northstars-my` | Windows Credential Manager `git:https://api.cloudflare.com` (email + Global API Key) | ✅ Active | Free tier |
| **Namecheap** | Domain registrar for northstars.my | Owner's account | ✅ Active | Yearly domain fee |
| **Zoho Mail** | Email hosting/receiving for @northstars.my (MX, SPF, DKIM; DMARC `p=reject` in Cloudflare DNS) – per-business mailboxes documented in `docs/email-architecture.md` | Owner's account | ✅ Active | Free plan |

## Payments

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **Stripe** (NORTH STAR SERVICES, Malaysia, MYR) | Card + FPX payments, Payment Links per package, Checkout Sessions, webhook → Worker | `C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (LIVE secret key) | ✅ Active | Per-transaction fee |
| **Maybank** | Bank account for payouts and manual transfers | Owner's records | ✅ Active | – |

## Messaging & notifications

| Service | What it does | Credentials stored in | Status | Cost |
| --- | --- | --- | --- | --- |
| **Resend** (resend.com) | Transactional email fallback: OTP delivery and business mail from the `t.`/`e.`/`v.` mailboxes (see `docs/email-architecture.md`) | Windows Credential Manager `resend_api` + KV `config:resend_key` | ✅ Active (domain verified) | Free tier 3,000/month |
| **CallMeBot** | Personal WhatsApp gateway for the daily report (no Meta approval needed) | KV `config:callmebot_key` (pending) | ⏳ Pending key | Free |
| **WhatsApp Cloud API** (Meta) | Official WhatsApp sending from the business number (reports + future customer notifications) | KV `config:whatsapp_token`, `config:phone_number_id`, `config:admin_phone`, `config:whatsapp_template` (pending) | ⏳ Pending credentials | Free tier |
| **WhatsApp Business** (+60 11-5782 9925) | Main customer conversation channel, shown on the website | Owner's device | ✅ Active | Free |

## Website dependencies (loaded at runtime)

| Service | What it does | Status |
| --- | --- | --- |
| **Google Fonts** (Cairo, Tajawal on the public site; Sora, Manrope in the admin panel) | Typography, self-hosted at build via `next/font` | ✅ Used |
| **unpkg / Lucide icons** (v0.469.0) | Icon set | ✅ Used |
| **Tailwind CSS** (precompiled locally) | Styling – no CDN at runtime | ✅ Local file |

## Marketing & growth (pending / planned)

| Service | What it does | Credentials stored in | Status |
| --- | --- | --- | --- |
| **Google Business Profile** | Maps listing + reviews | Owner's Google account | ⏳ To create |
| **Meta Pixel / Google Tag** | Ad tracking + retargeting | Not installed in the Next.js app | ⏳ To configure |
| **Instagram** (@northstar1_travel) | Social presence | Owner's account | ✅ Active |
| **Booking.com / Klook / Agoda affiliates** | Commission links on `/travel-guide/` | Not yet registered | ⏳ Pending IDs |

## Internal tooling (no account needed)

| Tool | Purpose |
| --- | --- |
| `create-stripe-links.ps1` + `stripe-packages.json` | Creates Stripe Product/Price/Payment Link for each package |
| Next.js admin (`apps/web/src/app/admin/`) + `/api/admin/*` | Internal dashboard (orders, customers, reports, stock, users, audit, sessions, staff chat, inquiries, settings) |
| `PENDING.md`, `agent.md`, `docs/` | Project memory and business documentation |

---

## Quick reference – where each credential lives

```
GitHub         Windows Credential Manager   git:https://github.com
Cloudflare     Windows Credential Manager   git:https://api.cloudflare.com
Stripe         C:\Users\...\Temp\opencode\stripe.key
Resend         Windows Credential Manager   resend_api  (+ KV config:resend_key)
Admin token    KV config:admin_token        (legacy token, deprecated)
CallMeBot      KV config:callmebot_key      (pending)
WhatsApp API   KV config:whatsapp_token ... (pending)
TURN           Worker secrets TURN_KEY_ID, TURN_KEY_API_TOKEN
```
