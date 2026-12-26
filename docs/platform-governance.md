# Alyafie Group Platform Governance & Ownership

**Date:** 2026-12-23
**Platform:** Next.js 16 + Cloudflare Workers + Cloudflare Pages + D1
**Production Domain:** northstars.my
**Admin Panel:** northstars.my/admin/

The access-control model is documented in [`access-control.md`](./access-control.md);
the mailbox layout in [`email-architecture.md`](./email-architecture.md).

---

## 👑 Supreme Leaders (Super Admins)

Two supreme leaders own the platform with ultimate authority. **Neither can remove the other** through the platform.

| # | Name | Primary Email | Alias Email | Role | Business |
|---|------|--------------|-------------|------|----------|
| 1 | Maryam Nasir | maryam@northstars.my | maryam.alyafie01@gmail.com | **Super Admin / Supreme Leader** | `group` |
| 2 | Yusof Nasir | yusof@northstars.my | *Ask at first login* | **Super Admin / Supreme Leader** | `group` |

### Supreme Leader powers

Both leaders can:
- ✅ Create, edit and deactivate/delete admin users (except the other leader)
- ✅ Assign roles and tick individual permissions for any user
- ✅ Assign a user to a business unit (Travel, eCommerce, Ventures, Group)
- ✅ Manage stock inventory (add, adjust, restock, refund)
- ✅ View all orders, leads and audit logs
- ✅ Generate and export reports (CSV)
- ✅ Manage their own profile photo
- ✅ Access all business experiences and all department/management channels
- ✅ Configure Stripe keys/Payment Links through the Worker API

### Mutual protection

❌ **Neither leader can delete, deactivate or demote the other**, and neither can edit the other's permissions. Removing a Supreme Leader requires direct D1 database access outside the platform UI. This is intentional.

---

## 🔐 Authentication System

### Admin login (OTP – the only flow)

- 6-digit OTP sent by email via **Resend** (domain verified).
- OTP expires after 10 minutes; per-email cooldown and per-IP rate limiting.
- 5 wrong codes → 15-minute lockout; 2FA backup codes still work while locked.
- After verification: a 24-hour sliding session token, sent as `Authorization: Bearer <token>`.
- No passwords, no Cloudflare Zero Trust Access (the owner declined it; the Worker ignores `Cf-Access-*` headers unless a signed JWT validates against configured values).

### Turnstile CAPTCHA

Cloudflare Turnstile protects the login OTP request and `/api/checkout` when
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured. Widget `northstars-admin`, site
key `0x4AAAAAAG7THiOqhcrktS76` (public).

---

## 🏗️ System Architecture

### Configured values (public, safe to commit)

| Setting | Value | Where |
|---------|-------|-------|
| Turnstile site key (public) | `0x4AAAAAAG7THiOqhcrktS76` | Widget `northstars-admin`, domain `northstars.my` |
| Web Analytics token (public) | `d54ec6736714411b9373ca7acb947823` | RUM site `northstars.my` |
| Pages project | `northstars-my` (`northstars-my.pages.dev`) | Custom domain `northstars.my` |
| D1 database | `northstar-admin` (`84cba5ae-b107-43fa-96fb-13e6416e86d6`) | Worker binding `ADMIN_DB` |
| Worker | `northstar-api` | Route `northstars.my/api/*` |
| Zero Trust team domain | `autumn-moon-7948.cloudflareaccess.com` | Not used for `/admin/` (no Access application) |

### Worker secrets (set, values never committed)

| Secret | Purpose |
|--------|---------|
| `STRIPE_KEY` | Live Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signature verification |
| `RESEND_KEY` | OTP + report email delivery |
| `TURNSTILE_SECRET_KEY` | Turnstile CAPTCHA server verification |
| `ADMIN_SEED_EMAIL` | First super-admin bootstrap |
| `EMAIL_FROM` | Default group/system sender (see `email-architecture.md`) |
| `CF_ANALYTICS_TOKEN` | GraphQL Analytics for the daily analytics report |
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare Realtime TURN for staff calls |

Per-business sender overrides (`EMAIL_FROM_TRAVEL`, `EMAIL_FROM_ECOMMERCE`,
`EMAIL_FROM_VENTURES`) are optional.

### Rebuild command (production)

```powershell
$env:NEXT_PUBLIC_TURNSTILE_SITE_KEY = '0x4AAAAAAG7THiOqhcrktS76'
$env:NEXT_PUBLIC_CF_ACCESS_LOGIN_URL = 'https://autumn-moon-7948.cloudflareaccess.com/cdn-cgi/access/login'
$env:NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN = 'd54ec6736714411b9373ca7acb947823'
pnpm build
wrangler pages deploy apps/web/out/ --project-name=northstars-my --branch=main
```

### Infrastructure (all $0 on Cloudflare Free)

| Layer | Service | Free tier | Usage |
|-------|---------|-----------|-------|
| Hosting | Cloudflare Pages | Unlimited static, 500 builds/mo | Next.js static export |
| Compute | Cloudflare Workers | 100K requests/day | API, Stripe webhook, AI |
| Database | Cloudflare D1 | 5GB storage | Users, sessions, stock, chat, audit |
| Cache | Workers KV | 1GB storage | Orders, leads, counters, rate limits |
| AI | Workers AI | 10K requests/day | Itinerary planner |
| Email sending | Cloudflare Email Sending + Resend | Verified destinations / 3K emails/mo | Business mail, OTP, reports |
| Email receiving | Zoho Mail | Free plan | Mailboxes and groups |
| Analytics | Cloudflare Web Analytics | Unlimited | Cookie-free traffic tracking |
| Security | Cloudflare WAF/Transform Rules | Unlimited | CSP, rate limiting, CORS |
| DNS | Cloudflare DNS | Unlimited | northstars.my zone management |

### Route structure

```
PUBLIC SITE (Cloudflare Pages)
GET  /                        → Travel home page (AR default)
GET  /en/*, /ms/*             → Localized pages
GET  /medical/, /ecommerce/, /ventures/ → Business pages
GET  /group/                  → Group hierarchy
GET  /admin/login             → Admin OTP login

ADMIN API (Cloudflare Worker, permission-gated)
GET  /admin/orders            → orders.view
PUT  /admin/orders/:ref/status→ orders.update_status
POST /admin/orders/:ref/refund→ orders.refund
GET  /admin/stock             → stock.view
POST /admin/stock/adjust      → stock.adjust
GET  /admin/users             → users.view
POST /admin/users             → users.create
PUT  /admin/users/:id/permissions → users.permissions
GET  /admin/audit             → audit.view
GET  /admin/reports           → reports.view
POST /admin/reports/run       → reports.run
GET  /admin/staff/threads     → chat.use
...
```

The permission catalog and the full gate list are in `access-control.md` and
`worker.mjs`.

---

## 💾 Database schema (Cloudflare D1)

| Table | Purpose |
|-------|---------|
| `admin_users` | Accounts: role, business unit, active flag |
| `admin_sessions` | OTP and session tokens with expiry |
| `backup_codes` | Hashed one-time 2FA backup codes |
| `user_permissions` | Per-user allow/deny overrides |
| `login_attempts` | OTP failure counters and lockouts |
| `stock_items` | Inventory for packages, services, products |
| `stock_adjustments` | Audit trail of stock changes |
| `audit_logs` | Every admin action with user, action, resource, IP |
| `rate_limits` | Per-IP endpoint rate limiting |
| `staff_threads` / `staff_thread_members` / `staff_messages` | Internal team chat, scoped by business unit |
| `staff_calls` / `staff_call_ice` / `staff_call_rooms` / `staff_call_participants` / `staff_call_peers` / `staff_call_peer_ice` | 1:1 and group WebRTC calls |

### Seed data (hardcoded Supreme Leaders)

| id | email | alias_email | name | role | business | is_active |
|----|-------|-------------|------|------|----------|-----------|
| `admin_maryam_001` | maryam@northstars.my | maryam.alyafie01@gmail.com | Maryam Nasir | super_admin | group | 1 |
| `admin_yusof_001` | yusof@northstars.my | (ask at login) | Yusof Nasir | super_admin | group | 1 |

---

## 🔒 Security model

### Authentication

1. **Bearer session token** – obtained through OTP email login (`Authorization: Bearer <token>`).
2. Cloudflare Access is **not** used; edge headers are ignored unless a valid signed JWT matches `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD`.

### Authorization

- Permission-based RBAC (`can(user, permission)`), with role defaults and per-user overrides.
- `super_admin` bypasses all checks; `admin` and `staff` get their template plus overrides.
- Business-unit scoping applies on top for chat and colleague visibility.

### Protection mechanisms

- Rate limiting on write endpoints (per IP, in D1)
- CSRF origin check (only `https://northstars.my`)
- Stripe webhook HMAC-SHA256 signature verification
- Webhook amount verification against catalogue prices
- Content-Security-Policy and security headers
- Turnstile CAPTCHA on sensitive forms
- Optional admin IP allowlist (`config:admin_ip_allowlist` in KV)
- Audit logging of privileged actions
- Self-elevation guards and Supreme Leader protection

---

## 📋 Pending owner actions

| Item | Action required | Where |
|------|-----------------|-------|
| Stripe TEST key | Provide `sk_test_...` for test-mode verification | Worker secret `STRIPE_KEY` |
| Stripe LIVE manual test | Buy the RM 10 product to confirm funds reach the bank | Manual test via Stripe dashboard |
| Affiliate IDs | Register Booking.com / Klook / Agoda when ready | Travel guide links |
| Zoho groups | Remove retired generic groups, keep per-business groups | Zoho Mail admin |
| Profile photos | Yusof's alias email to be provided at first login | Admin UI → Profile |

---

## 🚨 Emergency contacts

- **GitHub repository:** mynorthstars/mynorthstars.github.io
- **Supreme Leader removal:** direct D1 access only (not available in the platform UI)
- **Cloudflare account:** cloudflare@northstars.my (Global API Key in Windows Credential Manager)
- **Stripe account:** NORTH STAR SERVICES (Malaysia, MYR) — live key in the approved temp path
